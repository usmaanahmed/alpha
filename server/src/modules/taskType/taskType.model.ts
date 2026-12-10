import mongoose from "mongoose";
import type { TaskTypeDocument } from "./taskType.types.js";

const taskTypeSchema = new mongoose.Schema({
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  icon: {
    type: String,
    default: "clipboard",
  },
  color: {
    type: String,
    default: "#6366f1",
  },
}, {
  timestamps: true,
});

// Two task types of the same organization cannot share a name.
taskTypeSchema.index({ organization: 1, name: 1 }, { unique: true });

export const TaskTypeModel = mongoose.model<TaskTypeDocument>("TaskType", taskTypeSchema);
