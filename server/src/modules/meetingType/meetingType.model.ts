import mongoose from "mongoose";
import type { MeetingTypeDocument } from "./meetingType.types.js";

const meetingTypeSchema = new mongoose.Schema({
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
    default: "users",
  },
  color: {
    type: String,
    default: "#6366f1",
  },
}, {
  timestamps: true,
});

// Two meeting types of the same organization cannot share a name.
meetingTypeSchema.index({ organization: 1, name: 1 }, { unique: true });

export const MeetingTypeModel = mongoose.model<MeetingTypeDocument>("MeetingType", meetingTypeSchema);
