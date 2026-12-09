import type { EmploymentType, Gender, EmployeeDocument } from "./employee.types.js";

export type { EmploymentType, Gender, EmployeeDocument } from "./employee.types.js";

import mongoose from "mongoose";
import { attachmentSchema } from "../../types/attachment.schema.js";

// One internal note that HR wrote about the employee. It is its own schema,
// so mongoose gives every note an _id we can use to delete it.
const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  body: {
    type: String,
    default: "",
    trim: true,
  },
  // Who wrote it: the name of the employee, or "Organization".
  createdByName: {
    type: String,
    default: "",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const employeeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  phone: {
    type: String,
    default: "",
    trim: true,
  },
  organization: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Organization",
    required: true,
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Department",
    required: true,
  },
  role: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Role",
    required: true,
  },
  status: {
    type: String,
    enum: ["active", "inactive"],
    default: "active",
  },
  // --- HR profile ---
  photo: {
    type: String,
    default: "",
  },
  designation: {
    type: String,
    default: "",
    trim: true,
  },
  qualification: {
    type: String,
    default: "",
    trim: true,
  },
  employmentType: {
    type: String,
    enum: ["full_time", "part_time", "intern", "contract"],
    default: "full_time",
  },
  joiningDate: {
    type: Date,
    default: null,
  },
  dateOfBirth: {
    type: Date,
    default: null,
  },
  gender: {
    type: String,
    enum: ["male", "female", "other", ""],
    default: "",
  },
  address: {
    type: String,
    default: "",
    trim: true,
  },
  city: {
    type: String,
    default: "",
    trim: true,
  },
  exitDate: {
    type: Date,
    default: null,
  },
  exitReason: {
    type: String,
    default: "",
    trim: true,
  },
  // The papers of the employee (contract, CV...) and the internal notes.
  // select: false keeps them out of the employee list, so the table does not
  // carry them. Only the detail page asks for them by name.
  documents: {
    type: [attachmentSchema],
    default: [],
    select: false,
  },
  notes: {
    type: [noteSchema],
    default: [],
    select: false,
  },
}, {
  timestamps: true,
});

// One email can be used only one time inside the same organization.
employeeSchema.index({ organization: 1, email: 1 }, { unique: true });

export const Employee = mongoose.model<EmployeeDocument>("Employee", employeeSchema);
