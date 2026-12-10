import type mongoose from "mongoose";

export type TaskRequestStatus = "pending" | "approved" | "rejected";
export type TaskRequestPriority = "low" | "medium" | "high" | "urgent";

// One saved task request of an employee.
//
// A request is only a question: "please give me this task". Nothing exists in
// the task list until somebody approves it. At that moment a real task is made
// for the employee who asked (see taskRequest.service).
export interface TaskRequestDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  title: string;
  description: string;
  priority: TaskRequestPriority;
  dueDate: Date | null;
  status: TaskRequestStatus;
  // Always written for a rejection, optional for an approval.
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  // The real task that was made when the request was approved.
  task: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// What the "Request a task" window sends.
export interface TaskRequestInput {
  title: string;
  description?: string;
  priority: TaskRequestPriority;
  // Text like "2026-07-30", or empty for "no date".
  dueDate?: string;
}

// What the approve and reject buttons send.
export interface TaskRequestDecisionInput {
  decisionNote?: string;
}

// One request as the screens read it.
export interface TaskRequestRow {
  _id: string;
  employee: {
    _id: string;
    name: string;
    designation: string;
    photo: string;
    roleName: string;
  } | null;
  title: string;
  description: string;
  priority: TaskRequestPriority;
  dueDate: Date | null;
  status: TaskRequestStatus;
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  createdAt: Date;
}
