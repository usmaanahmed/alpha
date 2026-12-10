import type mongoose from "mongoose";

export interface TaskTypeInput {
  name: string;
  icon: string;
  color: string;
}

export interface TaskTypeIds {
  id: string;
}

// One kind of work an organization gives out, for example "Bug fix" or
// "Client follow-up". Every organization makes its own list.
export interface TaskTypeDocument extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  name: string;
  // A short word such as "bug" or "briefcase". The browser keeps a picture
  // for each word (client/src/lib/taskTypeIcons.ts).
  icon: string;
  // A hex colour such as "#6366f1".
  color: string;
  createdAt: Date;
  updatedAt: Date;
}
