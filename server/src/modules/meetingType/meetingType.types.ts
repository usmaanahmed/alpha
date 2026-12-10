import type mongoose from "mongoose";

// The icons an organization can give to a meeting type. The browser keeps a
// picture for every one of these words (client/src/lib/meetingTypeIcons.ts),
// so the two lists must stay the same.
export const MEETING_TYPE_ICONS = [
  "users",
  "briefcase",
  "handshake",
  "phone",
  "video",
  "presentation",
  "graduation",
  "interview",
  "target",
  "lightbulb",
  "review",
  "calendar",
  "chat",
  "coffee",
  "megaphone",
  "chart",
  "shield",
  "wrench",
  "money",
  "rocket",
] as const;

export interface MeetingTypeInput {
  name: string;
  icon: string;
  color: string;
}

export interface MeetingTypeIds {
  id: string;
}

// One kind of meeting an organization holds, for example "Client call" or
// "Weekly standup". Every organization makes its own list.
export interface MeetingTypeDocument extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  name: string;
  icon: string;
  // A hex colour such as "#6366f1", used by the dashboard charts.
  color: string;
  createdAt: Date;
  updatedAt: Date;
}
