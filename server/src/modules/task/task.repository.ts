import type { TaskIds, TaskInput, TaskKind, TaskReceiver } from "./task.types.js";
import mongoose from "mongoose";
import { Task } from "./task.model.js";
import { TaskTypeModel } from "../taskType/taskType.model.js";
import { Employee } from "../employee/employee.model.js";
import { TaskComment } from "./taskComment.model.js";
import type { LoggedInEmployee } from "../../utils/taskAccess.util.js";
import type { TaskDocument } from "./task.model.js";

export async function findEmployee(assignedToId: string, organizationId: string) {
  return Employee.findOne({
    _id: assignedToId,
    organization: organizationId,
  }).populate("role", "name permissions status");
}

export async function findEmployees(organizationId: string) {
  return Employee.find({
    organization: organizationId,
    status: "active",
  })
    .populate("department", "name")
    .populate("role", "name permissions status")
    .sort({ name: 1 })
    .lean();
}

export async function findTasks(filter: Record<string, unknown>) {
  return Task.find(filter)
    // "photo" is asked everywhere a person is asked, because every screen
    // that writes a name also draws the small round picture next to it.
    .populate("assignedTo", "name email photo phone")
    .populate("department", "name")
    .populate("taskType", "name icon color")
    .populate("assignedByEmployee", "name email photo phone")
    // The timeline keeps only ids, so we ask for the two names of every
    // line as well. Without this the dialog would show empty rows.
    .populate("assignmentHistory.employee", "name email photo")
    .populate("assignmentHistory.byEmployee", "name email photo phone")
    // The documents keep only the id of the person who sent them, and the
    // list shows that name under every file.
    .populate("attachments.uploadedBy", "name email photo")
    .sort({ createdAt: -1 })
    .lean();
}

// Only the tasks that were handed over at least once: their timeline has two
// or more lines. "extraFilter" lets an employee narrow this down to the tasks
// they once held.
export async function findHandedOverTasks(organizationId: string, extraFilter: Record<string, unknown>) {
  return Task.find({
    organization: organizationId,
    "assignmentHistory.1": { $exists: true },
    ...extraFilter,
  })
    .populate("taskType", "name icon color")
    .populate("assignedTo", "name photo")
    .populate("assignmentHistory.employee", "name photo")
    .sort({ updatedAt: -1 })
    .lean();
}

export async function readCommentCounts(organizationId: string) {
  return TaskComment.aggregate([
    { $match: { organization: new mongoose.Types.ObjectId(organizationId) } },
    { $group: { _id: "$task", count: { $sum: 1 } } },
  ]);
}

export async function findTask(task: TaskDocument) {
  return Task.findById(task._id)
    .populate("assignedTo", "name email photo phone")
    .populate("department", "name")
    .populate("taskType", "name icon color")
    .populate("assignedByEmployee", "name email photo phone")
    .populate("assignmentHistory.employee", "name email photo")
    .populate("assignmentHistory.byEmployee", "name email photo phone")
    .populate("attachments.uploadedBy", "name email photo")
    .lean();
}

export async function countComments(task: TaskDocument) {
  return TaskComment.countDocuments({
    task: task._id,
  });
}

export async function insertTask(
  input: TaskInput,
  organizationId: string,
  receiver: TaskReceiver,
  kind: TaskKind,
  me: LoggedInEmployee | null,
  status: "todo" | "in_progress" | "in_review" | "completed" | "cancelled",
  startDate: Date | null,
  dueDate: Date | null,
  tags: string[],
  taskTypeId: string | null,
) {
  // The department of a task is the department of the employee who
  // received it. A request sent to the organization has no such employee,
  // so it is counted in the department of the employee who sent it.
  // department stays undefined only if neither is known, which the service
  // never lets happen: mongoose would then refuse the task, because the
  // department is required.
  let assignedTo: mongoose.Types.ObjectId | null = null;
  let department: mongoose.Types.ObjectId | undefined = undefined;
  if (receiver.employee) {
    assignedTo = receiver.employee._id;
    department = receiver.employee.department;
  }
  else if (me) {
    department = me.employee.department;
  }
  return Task.create({
    title: input.title,
    description: input.description || "",
    organization: organizationId,
    department: department,
    assignedTo: assignedTo,
    assignedToOrganization: receiver.toOrganization,
    kind: kind,
    taskType: taskTypeId,
    assignedByType: me ? "manager" : "organization",
    assignedByEmployee: me ? me.employee._id : null,
    priority: input.priority,
    status: status,
    startDate: startDate,
    dueDate: dueDate,
    completedAt: status === "completed" ? new Date() : null,
    estimatedHours: input.estimatedHours || 0,
    tags: tags,
    remarks: input.remarks || "",
    // The first line of the timeline. There is no reason to write here,
    // because at this moment the task did not move, it was born.
    assignmentHistory: [
      {
        employee: assignedTo,
        toOrganization: receiver.toOrganization,
        byEmployee: me ? me.employee._id : null,
        byType: me ? "manager" : "organization",
        reason: "",
        at: new Date(),
      },
    ],
  });
}

// Used to check that a chosen task type belongs to this organization.
export async function findTaskTypeOfOrganization(taskTypeId: string, organizationId: string) {
  return TaskTypeModel.findOne({ _id: taskTypeId, organization: organizationId }).select("_id");
}

export async function findTaskDocument(ids: TaskIds, organizationId: string) {
  return Task.findOne({
    _id: ids.id,
    organization: organizationId,
  });
}

export async function saveTask(task: TaskDocument) {
  return task.save();
}

export async function findComments(task: TaskDocument) {
  return TaskComment.find({ task: task._id });
}

export async function removeTaskComment(task: TaskDocument) {
  return TaskComment.deleteMany({ task: task._id });
}

export async function removeTask(task: TaskDocument) {
  return Task.deleteOne({ _id: task._id });
}
