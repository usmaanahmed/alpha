// The business rules of the OLD task requests ("please give me this task").
//
// Today an employee simply creates the task themselves (to a manager or to
// the organization it is then called a request, see task.service.ts), so
// the screens no longer send these. The routes stay so the requests that
// were already sent can still be answered:
// - by the organization account,
// - by an employee whose role carries "tasks.assign",
// - by a team lead.
// Approving makes the real task, for the employee who asked.
import mongoose from "mongoose";
import * as taskRequestRepository from "./taskRequest.repository.js";
import * as taskRepository from "../task/task.repository.js";
import { getAssignableEmployees, findEmployeeToAssign } from "../task/task.service.js";
import { canGiveTasks } from "../../utils/taskAccess.util.js";
import type { ServiceActor } from "../../types/service.types.js";
import type {
  TaskRequestInput,
  TaskRequestRow,
} from "./taskRequest.types.js";
import type { TaskInput } from "../task/task.types.js";

// "2026-07-30" becomes a date. An empty or broken text means "no date".
function toDate(text: string | undefined) {
  if (!text) {
    return null;
  }
  const date = new Date(text);
  if (isNaN(date.getTime())) {
    return null;
  }
  return date;
}

// Turn a saved request into the row the screens read.
function toRow(request: any): TaskRequestRow {
  let employee: TaskRequestRow["employee"] = null;

  // The request is read with its employee filled in (an object) or only as an
  // id (when we read the requests of one employee).
  if (request.employee && request.employee.name) {
    employee = {
      _id: String(request.employee._id),
      name: request.employee.name,
      designation: request.employee.designation || "",
      photo: request.employee.photo || "",
      roleName: request.employee.role ? request.employee.role.name : "",
    };
  }

  return {
    _id: String(request._id),
    employee: employee,
    title: request.title,
    description: request.description || "",
    priority: request.priority,
    dueDate: request.dueDate || null,
    status: request.status,
    decisionNote: request.decisionNote || "",
    decidedAt: request.decidedAt || null,
    decidedByName: request.decidedByName || "",
    createdAt: request.createdAt,
  };
}

// GET /api/task-requests/mine
export async function getMyRequests(organizationId: string, employeeId: string) {
  const requests = await taskRequestRepository.findRequestsOfEmployee(organizationId, employeeId);
  return requests.map((request) => toRow(request));
}

// GET /api/task-requests
// The requests this person is allowed to answer.
//
// The organization sees all of them. Everybody else sees only the requests of
// the people they could give a task to, so the list follows exactly the same
// rules as the "assign to" dropdown of the task form.
export async function getRequestsToAnswer(actor: ServiceActor) {
  const organizationId = String(actor.user?.organizationId);

  if (!canGiveTasks(actor.employee)) {
    return {
      status: "forbidden" as const,
      message: "Only the organization, a manager and a team lead can answer task requests",
      data: [] as TaskRequestRow[],
    };
  }

  const requests = await taskRequestRepository.findAllRequests(organizationId);

  // The organization account is not an employee: it answers everything.
  if (!actor.employee) {
    return {
      status: "success" as const,
      message: "",
      data: requests.map((request) => toRow(request)),
    };
  }

  const assignable = await getAssignableEmployees(actor);
  const allowedIds: string[] = [];
  if (assignable.status === "success" && assignable.data) {
    for (const employee of assignable.data) {
      allowedIds.push(String(employee._id));
    }
  }

  const visibleRows: TaskRequestRow[] = [];
  for (const request of requests) {
    if (request.employee && allowedIds.includes(String(request.employee._id))) {
      visibleRows.push(toRow(request));
    }
  }

  return { status: "success" as const, message: "", data: visibleRows };
}

// POST /api/task-requests
// An employee asks for a task. It waits as "pending" until somebody answers.
export async function createRequest(
  organizationId: string,
  employeeId: string,
  input: TaskRequestInput
) {
  const employee = await taskRequestRepository.findActiveEmployee(organizationId, employeeId);

  if (!employee) {
    return { status: "invalid" as const, message: "Your employee account was not found" };
  }

  await taskRequestRepository.insertRequest({
    organization: organizationId,
    employee: employeeId,
    title: input.title,
    description: input.description || "",
    priority: input.priority,
    dueDate: toDate(input.dueDate),
  });

  return {
    status: "success" as const,
    message: "Your task request was sent",
    employeeName: employee.name,
  };
}

// PATCH /api/task-requests/:id/approve and /reject
//
// Approving makes the real task, so from that moment it shows in My Tasks of
// the employee. Rejecting only closes the request and keeps the reason for the
// employee to read.
export async function answerRequest(
  actor: ServiceActor,
  requestId: string,
  decision: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string
) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const note = decisionNote.trim();

  if (!canGiveTasks(me)) {
    return {
      status: "forbidden" as const,
      message: "Only the organization, a manager and a team lead can answer task requests",
    };
  }

  if (decision === "rejected" && note === "") {
    return { status: "invalid" as const, message: "Please write the reason of the rejection" };
  }

  if (!mongoose.isValidObjectId(requestId)) {
    return { status: "not_found" as const, message: "Task request not found" };
  }

  const request = await taskRequestRepository.findRequestById(organizationId, requestId);

  if (!request) {
    return { status: "not_found" as const, message: "Task request not found" };
  }

  if (request.status !== "pending") {
    return { status: "invalid" as const, message: "This request was already answered" };
  }

  const employeeId = String(request.employee);

  // The same rule as the task form: I can answer this request only when I am
  // allowed to give a task to this employee.
  const result = await findEmployeeToAssign(organizationId, employeeId, me);

  if (!result.employee) {
    return { status: "forbidden" as const, message: result.message };
  }

  // Close the request first. Only one person can win this step, so a task
  // is never made twice for the same request.
  const answered = await taskRequestRepository.answerPendingRequest(
    organizationId,
    requestId,
    decision,
    note,
    decidedByName
  );

  if (!answered) {
    return { status: "invalid" as const, message: "This request was already answered" };
  }

  if (decision === "rejected") {
    return {
      status: "success" as const,
      message: "Request rejected",
      employeeId: employeeId,
      title: request.title,
    };
  }

  // Approved: make the real task for the employee who asked.
  const taskInput: TaskInput = {
    title: request.title,
    description: request.description,
    assignedTo: employeeId,
    priority: request.priority,
    status: "todo",
  };

  try {
    const task = await taskRepository.insertTask(
      taskInput,
      organizationId,
      { ok: true, message: "", employee: result.employee, toOrganization: false },
      // The employee asked to do this work themselves, so it is a task.
      "task",
      me,
      "todo",
      null,
      request.dueDate || null,
      [],
      // A task made from a request has no type.
      null
    );
    await taskRequestRepository.saveTaskOfRequest(requestId, String(task._id));
  } catch (error) {
    // The task could not be saved, so the request goes back to waiting
    // instead of staying "approved" with no task behind it.
    await taskRequestRepository.reopenRequest(requestId);
    throw error;
  }

  return {
    status: "success" as const,
    message: "Request approved and the task was created",
    employeeId: employeeId,
    title: request.title,
  };
}
