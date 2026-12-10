import type mongoose from "mongoose";
import type { AttachmentData } from "../../types/attachment.schema.js";
import type { EmployeeDocument } from "../employee/employee.types.js";

export interface TaskInput {
  title: string;
  // The id of the employee who gets the task, or the word "organization"
  // when an employee sends it to the organization itself.
  assignedTo: string;
  taskType?: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "cancelled" | "in_progress" | "completed" | "todo" | "in_review";
  description?: string;
  startDate?: string;
  dueDate?: string;
  estimatedHours?: number;
  tags?: string;
  remarks?: string;
}

export interface TaskStatusInput {
  status: "cancelled" | "in_progress" | "completed" | "todo" | "in_review";
  remarks?: string;
}

export interface TaskCommentInput {
  message?: string;
  // The id of the comment being answered. Empty for a main comment.
  parentComment?: string;
}

export interface TaskReassignInput {
  assignedTo: string;
  reason: string;
  resetStatus?: boolean;
}

export interface TaskOptions {
  view?: unknown;
}

// One "left incomplete" record: this employee had the task, and it was given
// to somebody else before they finished it.
export interface HandedOverRecord {
  // Task id + the number of the timeline line, so every record has its own key.
  _id: string;
  taskId: string;
  title: string;
  priority: TaskPriority;
  // The status the task has right now, with whoever holds it.
  currentStatus: TaskStatus;
  taskType: { _id: string; name: string; icon: string; color: string } | null;
  // The employee who did not finish it.
  employee: { _id: string; name: string; photo: string };
  // The employee who received it next.
  handedTo: { _id: string; name: string; photo: string } | null;
  currentHolder: { _id: string; name: string; photo: string } | null;
  reason: string;
  // When the task was taken away from this employee.
  at: Date;
}

export interface TaskIds {
  id: string;
  attachmentId: string;
}

export interface TaskCommentIds {
  id: string;
  commentId: string;
}

// How urgent the task is.
export type TaskPriority = "low" | "medium" | "high" | "urgent";

// Where the task is right now.
export type TaskStatus = "todo" | "in_progress" | "in_review" | "completed" | "cancelled";

// Who gave the task:
// - "organization" means the organization account created it,
// - "manager" means an EMPLOYEE created it. That employee is a manager or
//   a team lead, and assignedByEmployee says exactly who it was, so we
//   never needed a third value here.
export type TaskAssignerType = "organization" | "manager";

// What the work is called on the screen.
// - "task": work given down or sideways: by the organization, or by an
//   employee to a normal colleague.
// - "request": work an employee sends UP: to a manager (somebody whose role
//   carries "tasks.assign") or to the organization itself.
// Both behave exactly the same way (board, status, comments, files). Only
// the name is different, so the receiver knows it was asked, not ordered.
export type TaskKind = "task" | "request";

// Who is going to receive a task: one employee, or the organization itself.
// ok is false when the choice is not allowed, and message then says why.
export interface TaskReceiver {
  ok: boolean;
  message: string;
  // The employee who gets the task. It is null when it goes to the
  // organization.
  employee: EmployeeDocument | null;
  toOrganization: boolean;
}

// One line of the assignment timeline.
//
// The first line is written when the task is created, and one more line
// is written every time the task is given to somebody else. So the list
// always answers "who had this task, from when, and why did it move".
export interface AssignmentEntry {
  // The employee who received the task at that moment. It is null when the
  // task was sent to the organization, and toOrganization is then true.
  employee: mongoose.Types.ObjectId | null;
  toOrganization: boolean;
  // Who made this assignment. It stays null when the organization did it,
  // because an organization account is not an employee.
  byEmployee: mongoose.Types.ObjectId | null;
  byType: TaskAssignerType;
  // Why the task moved. The first line has no reason, because nothing
  // moved yet: the task was simply created.
  reason: string;
  at: Date;
}

// One stretch of real work on a task.
//
// A stretch opens the moment the task is moved to "in progress", and it
// closes the moment the task leaves that status again - finished, cancelled,
// or simply put back on the pile. So a task that is started, stopped and
// started again has two stretches, and the hours in between, when nobody was
// working on it, belong to neither.
//
// endedAt stays null while the work is still running.
export interface WorkSession {
  startedAt: Date;
  endedAt: Date | null;
}

// A task always belongs to one organization and is always given to
// one employee of that same organization.
export interface TaskDocument extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  organization: mongoose.Types.ObjectId;
  // Copied from the employee who receives the task, so we can group
  // and filter tasks by department without a second query.
  // For a request sent to the organization there is no receiving employee,
  // so it is the department of the employee who sent it.
  department: mongoose.Types.ObjectId;
  // The employee who has to do the task. It is null when an employee sent
  // the task to the organization itself, and assignedToOrganization is then
  // true.
  assignedTo: mongoose.Types.ObjectId | null;
  assignedToOrganization: boolean;
  // "task" or "request", see TaskKind above.
  kind: TaskKind;
  assignedByType: TaskAssignerType;
  // Filled only when an employee created the task.
  assignedByEmployee: mongoose.Types.ObjectId | null;
  // The kind of work, or null when the task has no type.
  taskType: mongoose.Types.ObjectId | null;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  estimatedHours: number;
  tags: string[];
  // A short note that the employee writes when changing the status.
  remarks: string;
  // The documents of the task itself: the brief, the design, the file the
  // employee has to work on. The files written inside a comment are not
  // here, they belong to that comment.
  attachments: AttachmentData[];
  // Every person who ever held this task, oldest first.
  assignmentHistory: AssignmentEntry[];
  // Every stretch this task spent in "in progress", oldest first. The time
  // spent on the task is read from this list and nowhere else.
  workSessions: WorkSession[];
  createdAt: Date;
  updatedAt: Date;
}

// One message written under a task.
//
// The comments are their own collection and not a list inside the task,
// because a long discussion would make every task of the list heavy, and
// the task list is read on every page. Here we read the comments only
// when somebody really opens one task.
//
// A comment can carry documents, exactly like the task itself: the
// employee answers "it is done" and puts the finished file with it.
export interface TaskCommentDocument extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  task: mongoose.Types.ObjectId;
  // Kept next to the task so a comment can never be read from another
  // organization, the same way every other collection of the app does it.
  organization: mongoose.Types.ObjectId;
  // The employee who wrote it. It stays null when the organization
  // account wrote it, because an organization is not an employee.
  author: mongoose.Types.ObjectId | null;
  authorType: "organization" | "employee";
  // null for a main comment, the id of the main comment for a reply.
  parentComment: mongoose.Types.ObjectId | null;
  message: string;
  attachments: AttachmentData[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskDetails {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  organization: mongoose.Types.ObjectId;
  department: mongoose.Types.ObjectId;
  assignedTo: mongoose.Types.ObjectId | {
    _id: mongoose.Types.ObjectId;
  } | null;
  // Tasks saved before requests existed do not have these two fields.
  assignedToOrganization?: boolean;
  kind?: TaskKind;
  assignedByType: TaskAssignerType;
  assignedByEmployee: mongoose.Types.ObjectId | null;
  priority: TaskPriority;
  status: TaskStatus;
  startDate: Date | null;
  dueDate: Date | null;
  completedAt: Date | null;
  estimatedHours: number;
  tags: string[];
  remarks: string;
  attachments: AttachmentData[];
  assignmentHistory: TaskAssignmentDetails[];
  workSessions: WorkSession[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskAssignmentDetails {
  _id?: mongoose.Types.ObjectId | string;
  employee: mongoose.Types.ObjectId | {
    _id: mongoose.Types.ObjectId;
  } | null;
  toOrganization?: boolean;
  byEmployee: mongoose.Types.ObjectId | null;
  byType: TaskAssignerType;
  reason: string;
  at: Date;
}

export interface CommentAuthor {
  _id: mongoose.Types.ObjectId;
  name: string;
  photo?: string;
}
