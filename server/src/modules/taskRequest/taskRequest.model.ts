import mongoose from "mongoose";
import type { TaskRequestDocument } from "./taskRequest.types.js";

const taskRequestSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    dueDate: { type: Date, default: null },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    decisionNote: { type: String, default: "", trim: true },
    decidedAt: { type: Date, default: null },
    decidedByName: { type: String, default: "" },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

taskRequestSchema.index({ organization: 1, createdAt: -1 });
taskRequestSchema.index({ organization: 1, employee: 1, createdAt: -1 });

export const TaskRequest = mongoose.model<TaskRequestDocument>(
  "TaskRequest",
  taskRequestSchema
);
