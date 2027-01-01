import type {
  TaskDetails,
  TaskDocument,
  TaskOptions,
  TaskIds,
  TaskInput,
  TaskKind,
  TaskReceiver,
  TaskStatusInput,
  TaskReassignInput,
} from "./task.types.js";
import * as repository from "./task.repository.js";
import type { ServiceActor, UploadedFile } from "../../types/service.types.js";
import mongoose from "mongoose";
import {
  canManageTask,
  canDeleteTask,
  whoGaveTheTask,
  whoHoldsTheTask,
  canSeeTask,
  canWriteComment,
  findTaskICanSee,
  findTaskICanRead,
} from "../../utils/taskAccess.util.js";
import type { LoggedInEmployee } from "../../utils/taskAccess.util.js";
import { can, readRolePermissions } from "../../utils/currentUser.util.js";
import { PERMISSIONS } from "../../config/permissions.js";
import { getMyTeamMemberIds } from "../../utils/team.util.js";
import { notifyTaskAssigned, notifyTaskProgress, notifyTaskProgressToAssignee, notifyTaskChanged } from "../../utils/notification.util.js";
import { deleteTaskFile } from "../../middlewares/upload.middleware.js";

// ---------------------------------------------------------------------------
// Small helpers used by the routes below
// ---------------------------------------------------------------------------
// The date inputs of the form send text like "2026-07-30".
// An empty text means "no date", so we save null.
function toDate(text: string | undefined) {
  if (!text) {
    return null;
  }
  const date = new Date(text);
  // new Date("hello") gives an invalid date, we do not want to save that.
  if (isNaN(date.getTime())) {
    return null;
  }
  return date;
}

// The tags input sends one text like "urgent, client".
// We cut it on every comma and throw away the empty pieces.
function toTags(text: string | undefined) {
  if (!text) {
    return [];
  }
  return text
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

// The form sends the chosen task type as an id, or an empty text for "no
// type". A type of ANOTHER organization must never be accepted, so we look
// it up inside this organization first.
//
// It answers with the id to save (null means "no type"), or with a message
// when the chosen type does not exist.
async function checkTaskType(taskTypeId: string | undefined, organizationId: string) {
  if (!taskTypeId) {
    return { ok: true, taskTypeId: null as string | null, message: "" };
  }
  const found = await repository.findTaskTypeOfOrganization(taskTypeId, organizationId);
  if (!found) {
    return { ok: false, taskTypeId: null as string | null, message: "This task type does not exist" };
  }
  return { ok: true, taskTypeId: taskTypeId as string | null, message: "" };
}

// getLoggedInEmployee lives in utils/taskAccess.util.ts, because the
// comments of a task need exactly the same answer.

// The word the "assign to" field sends when an employee chooses the
// organization itself instead of a person.
const ORGANIZATION_TARGET = "organization";

// Is THAT employee a manager?
//
// In this app a manager is simply somebody whose role carries
// "tasks.assign". It is the question we ask about the person who is going
// to receive the work, because work an employee sends to a manager is a
// request, not a task (see decideKind below).
//
// The employee must be read with .populate("role", "name permissions status"),
// so the permissions of the role are really there.
function isManager(employee: {
  role: unknown;
}) {
  const permissions = readRolePermissions(employee.role);
  return permissions.includes(PERMISSIONS.TASKS_ASSIGN);
}

// Find the employee who will receive the task and check that the
// logged in user is allowed to give a task to that person.
//
// The rules are the same for everybody, the organization and every
// employee alike:
// - the person must be an active employee of the same organization,
// - nobody can give a task to themselves.
// Whether the work is then called a task or a request is decided apart,
// by decideKind below.
export async function findEmployeeToAssign(
  organizationId: string,
  assignedToId: string,
  me: LoggedInEmployee | null,
) {
  const employee = await repository.findEmployee(assignedToId, organizationId);
  if (!employee) {
    return { employee: null, message: "Please choose an employee of your organization" };
  }
  if (employee.status === "inactive") {
    return { employee: null, message: "This employee is inactive" };
  }
  if (me && String(employee._id) === String(me.employee._id)) {
    return { employee: null, message: "You cannot give a task to yourself" };
  }
  return { employee: employee, message: "" };
}

// Read the "assign to" field: one employee, or the organization itself.
//
// Only an employee may send work to the organization. The organization
// cannot send work to itself, with one exception: the edit form of a request
// that is ALREADY with the organization sends "organization" back simply
// because the field kept its value, and that must not be refused.
//
// currentTask is the task being edited or reassigned, or null for a new one.
async function findReceiver(
  organizationId: string,
  assignedTo: string,
  me: LoggedInEmployee | null,
  currentTask: TaskDocument | null,
): Promise<TaskReceiver> {
  if (assignedTo === ORGANIZATION_TARGET) {
    const isAlreadyWithOrganization = currentTask !== null && currentTask.assignedToOrganization === true;
    if (!me && !isAlreadyWithOrganization) {
      return {
        ok: false,
        message: "The organization cannot give a task to itself",
        employee: null,
        toOrganization: false,
      };
    }
    return { ok: true, message: "", employee: null, toOrganization: true };
  }
  const result = await findEmployeeToAssign(organizationId, assignedTo, me);
  if (!result.employee) {
    return { ok: false, message: result.message, employee: null, toOrganization: false };
  }
  return { ok: true, message: "", employee: result.employee, toOrganization: false };
}

// Is this work a task or a request?
//
// Work given DOWN or SIDEWAYS is a task. Work an employee sends UP is a
// request: to a manager, or to the organization itself. The organization
// always gives tasks, because nobody stands above it.
function decideKind(me: LoggedInEmployee | null, receiver: TaskReceiver): TaskKind {
  if (!me) {
    return "task";
  }
  if (receiver.toOrganization) {
    return "request";
  }
  if (receiver.employee && isManager(receiver.employee)) {
    return "request";
  }
  return "task";
}

// Is this receiver the one who holds the task right now?
function isCurrentHolder(task: TaskDocument, receiver: TaskReceiver) {
  if (receiver.toOrganization) {
    return task.assignedToOrganization === true;
  }
  if (!receiver.employee || task.assignedToOrganization) {
    return false;
  }
  return String(task.assignedTo) === String(receiver.employee._id);
}

// Put the task in the hands of its receiver.
//
// The department follows the receiver, exactly like when the task was
// created. A request for the organization has no receiving employee, so it
// is counted in the department of the employee who sends it.
function putTaskWith(task: TaskDocument, receiver: TaskReceiver, me: LoggedInEmployee | null) {
  if (receiver.employee) {
    task.assignedTo = receiver.employee._id;
    task.assignedToOrganization = false;
    task.department = receiver.employee.department;
    return;
  }
  task.assignedTo = null;
  task.assignedToOrganization = true;
  if (me) {
    task.department = me.employee.department;
  }
}

// Write one more line in the timeline: the task went to this receiver now.
function writeAssignmentLine(
  task: TaskDocument,
  receiver: TaskReceiver,
  me: LoggedInEmployee | null,
  reason: string,
) {
  task.assignmentHistory.push({
    employee: receiver.employee ? receiver.employee._id : null,
    toOrganization: receiver.toOrganization,
    byEmployee: me ? me.employee._id : null,
    byType: me ? "manager" : "organization",
    reason: reason,
    at: new Date(),
  });
}

// The name the notifications write for the receiver.
function receiverName(receiver: TaskReceiver) {
  return receiver.employee ? receiver.employee.name : "the organization";
}

// After populate a person is an object with an _id; before it, only the id.
// This reads the id both ways, and answers "" for nobody.
function readPersonId(value: unknown) {
  if (!value) {
    return "";
  }
  if (typeof value === "object" && "_id" in value) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

// The first line of a timeline says who received the task at the very
// beginning. Tasks that were saved before the timeline existed do not have
// that line, so we build it back from three fields the task always had:
// who has it, who gave it, and the day it was created.
//
// This one is for reading: it only adds the line to the answer we send,
// it does not touch the database.
function addFirstAssignmentLine(task: TaskDetails) {
  const history = task.assignmentHistory || [];
  if (history.length > 0) {
    return task;
  }
  return {
    ...task,
    assignmentHistory: [
      {
        // The React list needs a key, and this line has no _id of its own
        // because it was never saved.
        _id: String(task._id) + "-first",
        employee: task.assignedTo,
        toOrganization: task.assignedToOrganization === true,
        byEmployee: task.assignedByEmployee,
        byType: task.assignedByType,
        reason: "",
        at: task.createdAt,
      },
    ],
  };
}

// The same missing line, but for writing.
//
// It must run BEFORE we change assignedTo, and before we push anything.
// Without it the timeline of an old task would start at the reassignment,
// and the employee who had the task first would be lost for good.
function keepFirstAssignmentLine(task: TaskDocument) {
  if (task.assignmentHistory.length > 0) {
    return;
  }
  task.assignmentHistory.push({
    employee: task.assignedTo,
    toOrganization: task.assignedToOrganization === true,
    byEmployee: task.assignedByEmployee,
    byType: task.assignedByType,
    reason: "",
    at: task.createdAt,
  });
}

// Every task in a list gets a few extra true/false fields, so the React
// side knows which buttons it can show for that row.
function addPermissionFlags(task: TaskDetails, me: LoggedInEmployee | null, myEmployeeId: string | null) {
  // The organization can change every task of its own organization. An
  // employee can change the tasks it created itself, and only while its role
  // still lets it edit tasks. canManageTask answers exactly that question,
  // and the edit route asks the very same one before it saves anything.
  const canEdit = canManageTask(task, me);
  // The person who received the task can move it to another status.
  const isMyTask = myEmployeeId !== null && readPersonId(task.assignedTo) === myEmployeeId;
  // The person who gave the task can move it too, even when their role
  // cannot edit tasks: after "In review" they are the one who decides what
  // happens next. The status route asks the very same question.
  const iGaveIt = myEmployeeId !== null && readPersonId(task.assignedByEmployee) === myEmployeeId;
  // Giving the task to somebody else needs the same right as editing it,
  // but a task that is already finished or cancelled has nothing left to
  // hand over, so the button disappears there.
  const isClosed = task.status === "completed" || task.status === "cancelled";
  return {
    ...task,
    canEdit: canEdit,
    // While the task is in review the assignee cannot change the status,
    // so the status control is hidden for them (the server checks it too).
    // A completed task is locked: nobody can move it anymore.
    canUpdateStatus: task.status !== "completed" && (canEdit || iGaveIt || (isMyTask && task.status !== "in_review")),
    canReassign: canEdit && !isClosed,
    // May this person add to the task: write a comment, hang a file on it?
    //
    // That asks the plain "am I part of this task?" question, which is the
    // same one every write route of this module asks before it saves
    // anything. It is its own flag because there is now one screen where
    // somebody may READ a task without being part of it: an approver opening
    // one of the tasks shown on a leave request. They see everything and add
    // nothing, and this flag is what tells the dialog to hide the two boxes
    // that would only give them an error.
    canComment: canSeeTask(task, me),
    // Writing in the discussion is narrower: only the person holding the
    // task and the person who gave it.
    canWriteComment: canWriteComment(task, me),
  };
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
// GET /api/tasks/assignable-employees
// The "assign to" dropdown of the task form is filled from here.
//
// The organization and every employee can give work to every active
// employee of the organization (never to themselves). An employee can also
// choose the organization itself, but the organization is not an employee,
// so that choice is added by the form and not by this list.
export async function getAssignableEmployees(actor: ServiceActor) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  // lean() gives plain objects, so we can add the extra flags below.
  const employees = await repository.findEmployees(organizationId);
  if (!me) {
    // The organization sees every active employee, and everything it gives
    // is a task, so no extra flag is needed.
    return {
      status: "success",
      data: employees,
    };
  }
  const myDepartmentId = String(me.employee.department);
  // The people of the teams I lead. For somebody who leads no team this
  // is simply an empty list and nothing below changes.
  const myTeamMemberIds = me.isTeamLead
    ? await getMyTeamMemberIds(organizationId, String(me.employee._id))
    : [];
  // Every person gets three flags, so the form can show the list clearly:
  // - isMyTeamMember: in a team I lead, shown first,
  // - isOtherDepartment: not in my own department,
  // - becomesRequest: a manager, so what I send them is a request.
  const assignable = [];
  for (const employee of employees) {
    // Never yourself.
    if (String(employee._id) === String(me.employee._id)) {
      continue;
    }
    // After populate the department field is the full department document.
    const departmentId = String(employee.department?._id);
    assignable.push({
      ...employee,
      isMyTeamMember: myTeamMemberIds.includes(String(employee._id)),
      isOtherDepartment: departmentId !== myDepartmentId,
      becomesRequest: isManager(employee),
    });
  }
  return {
    status: "success",
    data: assignable,
  };
}

// GET /api/tasks?view=assigned|created|mine
// Who sees what:
// - the organization, and an employee whose role carries "tasks.view_all",
//   see every task of the organization,
// - every other employee sees the tasks they created (view=created) or the
//   tasks they received themselves (view=assigned). Every employee can give
//   tasks and requests now, so everybody has both lists.
export async function getAllTasks(actor: ServiceActor, options: TaskOptions) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const filter: Record<string, unknown> = { organization: organizationId };
  // "view=mine" is the My Tasks page: everything I received AND everything I
  // gave, whatever my role is. The page itself lets me filter between the two.
  if (me && options.view === "mine") {
    filter.$or = [
      { assignedTo: me.employee._id },
      { assignedByEmployee: me.employee._id },
    ];
  }
  // "view=created" still narrows the list down for somebody who may read
  // everything, because that is the "the tasks I gave" page asking.
  else if (me && can(me, PERMISSIONS.TASKS_VIEW_ALL)) {
    if (options.view === "created") {
      filter.assignedByEmployee = me.employee._id;
    }
  }
  else if (me) {
    // Two lists: the tasks I gave (view=created) and the tasks I received.
    if (options.view === "created") {
      filter.assignedByEmployee = me.employee._id;
    }
    else {
      filter.assignedTo = me.employee._id;
    }
  }
  // lean() gives plain objects instead of mongoose documents, so we can
  // add the two extra fields to every task before sending them.
  const tasks = await repository.findTasks(filter);
  const myEmployeeId = me ? String(me.employee._id) : null;
  // How many comments each task has, so the card and the row can show the
  // little "3" next to the speech bubble.
  //
  // We ask that in ONE question for the whole organization instead of one
  // question per task: aggregate groups the comments by task and counts
  // each group.
  const commentCounts = await repository.readCommentCounts(organizationId);
  function countCommentsOf(taskId: string) {
    const line = commentCounts.find((item) => String(item._id) === taskId);
    return line ? line.count : 0;
  }
  const tasksWithFlags = tasks.map((task) => ({
    ...addPermissionFlags(addFirstAssignmentLine(task), me, myEmployeeId),
    commentCount: countCommentsOf(String(task._id)),
  }));
  return {
    status: "success",
    data: tasksWithFlags,
  };
}

// After populate, a person is a small object with a name and a photo. The
// lean() types do not know that, so we read it with this helper. It answers
// null when the person was deleted.
function readPerson(value: unknown) {
  if (!value || typeof value !== "object") {
    return null;
  }
  const person = value as { _id?: unknown; name?: string; photo?: string };
  if (!person.name) {
    return null;
  }
  return {
    _id: String(person._id),
    name: person.name,
    photo: person.photo || "",
  };
}

// GET /api/tasks/handed-over
// The tasks that were taken away from an employee before they finished them.
//
// Nothing extra is saved for this. The timeline of a task already says who
// held it and in which order, so every line EXCEPT the last one is somebody
// who passed the task on while it was still open (a finished or cancelled
// task cannot be reassigned, so those lines are always "left incomplete").
//
// Who sees what:
// - the organization, and a role with "tasks.view_all", see every employee,
// - everybody else sees only their own records.
export async function getHandedOverTasks(actor: ServiceActor) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const seesEveryone = !me || can(me, PERMISSIONS.TASKS_VIEW_ALL);
  const extraFilter: Record<string, unknown> = {};
  if (!seesEveryone && me) {
    extraFilter["assignmentHistory.employee"] = me.employee._id;
  }
  const tasks = await repository.findHandedOverTasks(organizationId, extraFilter);
  const records = [];
  for (const task of tasks) {
    const history = task.assignmentHistory;
    // The last line is the person who has the task now, so we stop before it.
    for (let index = 0; index < history.length - 1; index++) {
      const person = readPerson(history[index].employee);
      if (!person) {
        continue;
      }
      // An employee only sees their own records.
      if (!seesEveryone && me && person._id !== String(me.employee._id)) {
        continue;
      }
      // The next line of the timeline is the person who received the task.
      const nextLine = history[index + 1];
      records.push({
        _id: String(task._id) + "-" + index,
        taskId: String(task._id),
        title: task.title,
        priority: task.priority,
        currentStatus: task.status,
        taskType: task.taskType,
        employee: person,
        handedTo: readPerson(nextLine.employee),
        // Who has the task right now, so the screen can count how many
        // different people the task passed through.
        currentHolder: readPerson(task.assignedTo),
        reason: nextLine.reason || "",
        // The moment the next person received it is the moment this one lost it.
        at: nextLine.at,
      });
    }
  }
  // Newest first.
  records.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return {
    status: "success",
    data: records,
  };
}

// GET /api/tasks/:id
// One single task, with the very same shape and the very same true/false
// flags as one row of the list above, so the detail dialog cannot tell where
// its task came from.
//
// It exists for the screens that know an id but do not hold the list: the
// leave approval screen shows the tasks that would stall if a leave is
// approved, and pressing one of them opens it from here.
//
// findTaskICanRead is the READING door: it lets the people who are part of
// the task in, and also the approver of that employee's leave. Nobody gains
// the right to change anything, because every write route below still asks
// findTaskICanSee.
export async function getOneTask(actor: ServiceActor, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const found = await findTaskICanRead(organizationId, String(ids.id), me);
  if (!found.task) {
    let outcome = "invalid";
    if (found.status === 403) {
      outcome = "forbidden";
    }
    if (found.status === 404) {
      outcome = "not_found";
    }
    return {
      status: outcome,
      message: found.message,
    };
  }
  // The same populate as the list, so the dialog finds every name it draws.
  const task = await repository.findTask(found.task);
  // It may have been deleted after the access check. Do not read fields from null.
  if (!task) {
    throw new Error("Task was deleted while it was being read");
  }
  const myEmployeeId = me ? String(me.employee._id) : null;
  const commentCount = await repository.countComments(found.task);
  return {
    status: "success",
    data: {
      ...addPermissionFlags(addFirstAssignmentLine(task), me, myEmployeeId),
      commentCount: commentCount,
    },
  };
}

// POST /api/tasks
// The organization or any employee creates a task.
//
// When an employee sends it to a manager or to the organization, the very
// same thing is saved as a request (decideKind).
export async function createTask(actor: ServiceActor, input: TaskInput) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const receiver = await findReceiver(organizationId, input.assignedTo, me, null);
  if (!receiver.ok) {
    return {
      status: "invalid",
      message: receiver.message,
    };
  }
  const typeCheck = await checkTaskType(input.taskType, organizationId);
  if (!typeCheck.ok) {
    return {
      status: "invalid",
      message: typeCheck.message,
    };
  }
  const kind = decideKind(me, receiver);
  const status = input.status;
  const task = await repository.insertTask(input, organizationId, receiver, kind, me, status, toDate(input.startDate), toDate(input.dueDate), toTags(input.tags), typeCheck.taskTypeId);
  // The task is safely saved, so now we can ring the bell of the person who
  // received it. This is the moment the notification is born.
  await notifyTaskAssigned({
    organizationId: organizationId,
    taskTitle: task.title,
    // null rings the bell of the organization account.
    employeeId: receiver.employee ? String(receiver.employee._id) : null,
    employeeName: receiverName(receiver),
    byName: me ? me.employee.name : "",
    actorUserId: String(actor.user?.userId),
    isReassignment: false,
    isRequest: kind === "request",
  });
  return {
    status: "success",
    message: kind === "request" ? "Request sent successfully" : "Task created successfully",
    data: task,
  };
}

// PUT /api/tasks/:id
// The organization can edit every task; an employee only the tasks it
// created, and only while its role still carries "tasks.edit".
export async function updateTask(actor: ServiceActor, input: TaskInput, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const task = await repository.findTaskDocument(ids, organizationId);
  if (!task) {
    return {
      status: "not_found",
      message: "Task not found",
    };
  }
  if (!canManageTask(task, me)) {
    return {
      status: "forbidden",
      message: "You can edit only the tasks you created",
    };
  }
  const receiver = await findReceiver(organizationId, input.assignedTo, me, task);
  if (!receiver.ok) {
    return {
      status: "invalid",
      message: receiver.message,
    };
  }
  const typeCheck = await checkTaskType(input.taskType, organizationId);
  if (!typeCheck.ok) {
    return {
      status: "invalid",
      message: typeCheck.message,
    };
  }
  const status = input.status;
  // A completed task is locked. Its other details can still be corrected.
  if (task.status === "completed" && status !== "completed") {
    return {
      status: "invalid",
      message: "A completed task cannot be moved",
    };
  }
  // The edit form can also change the receiver. When that happens we write
  // a line in the timeline too, otherwise the timeline would say the task
  // never moved while it really did.
  const employeeChanged = !isCurrentHolder(task, receiver);
  if (employeeChanged) {
    // First put back the line of the person who has the task right now,
    // then write the line of the new one.
    keepFirstAssignmentLine(task);
    writeAssignmentLine(task, receiver, me, "Changed from the edit form");
    // A new receiver can turn a task into a request or back.
    task.kind = decideKind(me, receiver);
  }
  task.title = input.title;
  task.description = input.description || "";
  putTaskWith(task, receiver, me);
  task.priority = input.priority;
  task.taskType = typeCheck.taskTypeId ? new mongoose.Types.ObjectId(typeCheck.taskTypeId) : null;
  task.startDate = toDate(input.startDate);
  task.dueDate = toDate(input.dueDate);
  task.estimatedHours = input.estimatedHours || 0;
  task.tags = toTags(input.tags);
  task.remarks = input.remarks || "";
  // Where the task stood before this form was sent, so we can tell
  // afterwards whether the status really moved.
  const statusBefore = task.status;
  // We keep completedAt in the same line as the status:
  // it gets a date the first time the task becomes completed,
  // and it goes back to null if the task is opened again.
  if (status === "completed" && task.status !== "completed") {
    task.completedAt = new Date();
  }
  if (status !== "completed") {
    task.completedAt = null;
  }
  task.status = status;
  await repository.saveTask(task);
  // The edit form can hand the task to another person. When that happened,
  // that person has to hear about it exactly like on a reassignment.
  if (employeeChanged) {
    await notifyTaskAssigned({
      organizationId: organizationId,
      taskTitle: task.title,
      employeeId: whoHoldsTheTask(task),
      employeeName: receiverName(receiver),
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
      isReassignment: true,
      isRequest: task.kind === "request",
    });
  }
  // The person doing the work hears that it changed under their hands. Not
  // when the task also moved to somebody else: that person already got the
  // much better sentence "You were given the task ..." a few lines above.
  if (!employeeChanged) {
    await notifyTaskChanged({
      organizationId: organizationId,
      taskTitle: task.title,
      assigneeEmployeeId: whoHoldsTheTask(task),
      wasDeleted: false,
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
    });
  }
  // The edit form can move the task on the board as well, and that is news
  // for whoever gave the task out. In practice they are usually the one
  // filling in this form, and notifyTaskProgress stays quiet in that case.
  if (statusBefore !== task.status) {
    await notifyTaskProgress({
      organizationId: organizationId,
      taskTitle: task.title,
      newStatus: task.status,
      assignerEmployeeId: whoGaveTheTask(task),
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
      isRequest: task.kind === "request",
    });
    // The person doing the work hears it too, when somebody else moved it.
    await notifyTaskProgressToAssignee({
      organizationId: organizationId,
      taskTitle: task.title,
      newStatus: task.status,
      assigneeEmployeeId: whoHoldsTheTask(task),
      assignerEmployeeId: whoGaveTheTask(task),
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
      isRequest: task.kind === "request",
    });
  }
  return {
    status: "success",
    message: "Task updated successfully",
    data: task,
  };
}

// PATCH /api/tasks/:id/status
// This is the small form the employee uses on its own task.
// The organization and the manager who created the task can also use it.
export async function updateTaskStatus(actor: ServiceActor, input: TaskStatusInput, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const task = await repository.findTaskDocument(ids, organizationId);
  if (!task) {
    return {
      status: "not_found",
      message: "Task not found",
    };
  }
  if (me) {
    const isMyTask = String(task.assignedTo) === String(me.employee._id);
    const iCreatedThisTask = String(task.assignedByEmployee) === String(me.employee._id);
    if (!isMyTask && !iCreatedThisTask) {
      return {
        status: "forbidden",
        message: "This task is not yours",
      };
    }
    // Rule: once the task is in review, the person doing the work cannot move
    // it anymore. Only the one who gave the task out (or the organization)
    // decides what happens after the review.
    if (task.status === "in_review" && isMyTask && !iCreatedThisTask) {
      return {
        status: "forbidden",
        message: "This task is in review, only the person who assigned it can change its status",
      };
    }
  }
  // A completed task is locked for everybody, the organization included.
  if (task.status === "completed") {
    return {
      status: "forbidden",
      message: "A completed task cannot be moved",
    };
  }
  const status = input.status;
  // Where the task was before this request. We read it now, because two
  // lines below task.status is already the new one, and the notification is
  // only worth sending when the card really moved.
  const statusBefore = task.status;
  // The task was not completed before (checked above), so a completion date
  // only has to be written when it becomes completed now.
  task.completedAt = status === "completed" ? new Date() : null;
  task.status = status;
  task.remarks = input.remarks || "";
  await repository.saveTask(task);
  // The person who gave this task out is waiting for the work, so they hear
  // that it moved. notifyTaskProgress says nothing when that person is the
  // one who just moved it themselves.
  if (statusBefore !== task.status) {
    await notifyTaskProgress({
      organizationId: organizationId,
      taskTitle: task.title,
      newStatus: task.status,
      assignerEmployeeId: whoGaveTheTask(task),
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
      isRequest: task.kind === "request",
    });
    // The person doing the work hears it too, when somebody else moved it.
    await notifyTaskProgressToAssignee({
      organizationId: organizationId,
      taskTitle: task.title,
      newStatus: task.status,
      assigneeEmployeeId: whoHoldsTheTask(task),
      assignerEmployeeId: whoGaveTheTask(task),
      byName: me ? me.employee.name : "",
      actorUserId: String(actor.user?.userId),
      isRequest: task.kind === "request",
    });
  }
  return {
    status: "success",
    message: "Task status updated",
    data: task,
  };
}

// PATCH /api/tasks/:id/reassign
// Give the task to somebody else. This is not the same thing as editing
// the task: nothing about the work changes, only the person who has to do
// it, and the move is written in the timeline with its reason.
export async function reassignTask(actor: ServiceActor, input: TaskReassignInput, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const task = await repository.findTaskDocument(ids, organizationId);
  if (!task) {
    return {
      status: "not_found",
      message: "Task not found",
    };
  }
  // Same rule as editing: the organization can move every task, an employee
  // can move only the tasks they created themselves.
  if (!canManageTask(task, me)) {
    return {
      status: "forbidden",
      message: "You can reassign only the tasks you created",
    };
  }
  if (task.status === "completed" || task.status === "cancelled") {
    return {
      status: "invalid",
      message: "A finished or cancelled task cannot be reassigned",
    };
  }
  const receiver = await findReceiver(organizationId, input.assignedTo, me, task);
  if (!receiver.ok) {
    return {
      status: "invalid",
      message: receiver.message,
    };
  }
  if (isCurrentHolder(task, receiver)) {
    return {
      status: "invalid",
      message: "This task is already assigned to " + receiverName(receiver),
    };
  }
  // This has to happen while assignedTo is still the OLD employee, so the
  // first line of the timeline keeps the right person.
  keepFirstAssignmentLine(task);
  putTaskWith(task, receiver, me);
  writeAssignmentLine(task, receiver, me, input.reason);
  // The new receiver decides again whether this is a task or a request.
  task.kind = decideKind(me, receiver);
  // The remarks are the note of the person who had the task before, so
  // when the new person starts from zero we clear them together with the
  // status. Without the reset the work simply continues where it was.
  if (input.resetStatus) {
    task.status = "todo";
    task.completedAt = null;
    task.remarks = "";
  }
  await repository.saveTask(task);
  await notifyTaskAssigned({
    organizationId: organizationId,
    taskTitle: task.title,
    employeeId: whoHoldsTheTask(task),
    employeeName: receiverName(receiver),
    byName: me ? me.employee.name : "",
    actorUserId: String(actor.user?.userId),
    isReassignment: true,
    isRequest: task.kind === "request",
  });
  return {
    status: "success",
    message: "Task reassigned successfully",
    data: task,
  };
}

// POST /api/tasks/:id/attachments
// Add one or more documents to the task itself.
//
// This request does not carry JSON but a multipart form, because a file
// cannot travel inside JSON. uploadTaskFiles already saved the files on
// the disk before we arrive here, so our only job is to write the small
// card of every file inside the task.
//
// Everybody who can open the task can add a document: the manager puts
// the brief, and the employee puts the finished work.
export async function addTaskAttachments(actor: ServiceActor, ids: TaskIds, uploadedFiles: UploadedFile[]) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const files = uploadedFiles;
  const found = await findTaskICanSee(organizationId, String(ids.id), me);
  if (!found.task) {
    // The files are already on the disk and nobody will ever use them.
    files.forEach((file) => deleteTaskFile(file.filename));
    let outcome = "invalid";
    if (found.status === 403) {
      outcome = "forbidden";
    }
    if (found.status === 404) {
      outcome = "not_found";
    }
    return {
      status: outcome,
      message: found.message,
    };
  }
  if (files.length === 0) {
    return {
      status: "invalid",
      message: "Please choose at least one file",
    };
  }
  files.forEach((file) => {
    found.task.attachments.push({
      fileName: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      uploadedBy: me ? me.employee._id : null,
      uploadedByType: me ? "employee" : "organization",
      uploadedAt: new Date(),
    });
  });
  await repository.saveTask(found.task);
  return {
    status: "success",
    message: files.length === 1 ? "File attached" : "Files attached",
    data: found.task.attachments,
  };
}

// DELETE /api/tasks/:id/attachments/:attachmentId
// Remove one document from the task. The person who sent it can always
// remove it, and the owner of the task can remove any of them.
export async function deleteTaskAttachment(actor: ServiceActor, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  // validateIdParam only checked the id of the task, so we check this
  // second id ourselves before asking the database anything.
  if (!mongoose.isValidObjectId(ids.attachmentId)) {
    return {
      status: "invalid",
      message: "Invalid file id",
    };
  }
  const found = await findTaskICanSee(organizationId, String(ids.id), me);
  if (!found.task) {
    let outcome = "invalid";
    if (found.status === 403) {
      outcome = "forbidden";
    }
    if (found.status === 404) {
      outcome = "not_found";
    }
    return {
      status: outcome,
      message: found.message,
    };
  }
  // id() finds the line of the list that has this _id.
  const attachment = found.task.attachments.find(function (file) {
    return String(file._id) === ids.attachmentId;
  });
  if (!attachment) {
    return {
      status: "not_found",
      message: "File not found",
    };
  }
  const iSentThisFile = me !== null && String(attachment.uploadedBy) === String(me.employee._id);
  if (!iSentThisFile && !canManageTask(found.task, me)) {
    return {
      status: "forbidden",
      message: "You can remove only the files you sent",
    };
  }
  // First the line in the database, then the real file on the disk.
  found.task.attachments = found.task.attachments.filter(function (file) {
    return String(file._id) !== ids.attachmentId;
  });
  await repository.saveTask(found.task);
  deleteTaskFile(attachment.fileName);
  return {
    status: "success",
    message: "File removed",
  };
}

// DELETE /api/tasks/:id
export async function deleteTask(actor: ServiceActor, ids: TaskIds) {
  const organizationId = String(actor.user?.organizationId);
  const me = actor.employee;
  const task = await repository.findTaskDocument(ids, organizationId);
  if (!task) {
    return {
      status: "not_found",
      message: "Task not found",
    };
  }
  if (!canDeleteTask(task, me)) {
    return {
      status: "forbidden",
      message: "You can delete only the tasks you created",
    };
  }
  // The task goes away, so everything that hangs on it has to go away
  // too, otherwise the comments would stay forever in the database and
  // the files would stay forever on the disk.
  const comments = await repository.findComments(task);
  task.attachments.forEach((file) => deleteTaskFile(file.fileName));
  comments.forEach((comment) => {
    comment.attachments.forEach((file) => deleteTaskFile(file.fileName));
  });
  // Read before the task is gone: afterwards there is nobody left to name.
  const taskTitle = task.title;
  const assigneeId = whoHoldsTheTask(task);
  await repository.removeTaskComment(task);
  await repository.removeTask(task);
  await notifyTaskChanged({
    organizationId: organizationId,
    taskTitle: taskTitle,
    assigneeEmployeeId: assigneeId,
    wasDeleted: true,
    byName: me ? me.employee.name : "",
    actorUserId: String(actor.user?.userId),
  });
  return {
    status: "success",
    message: "Task deleted successfully",
  };
}
