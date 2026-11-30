import mongoose from "mongoose";

import type { SalaryDocument } from "./salary.types.js";

// Preserve existing type imports used by other modules and seed scripts.
export type { SalaryDocument } from "./salary.types.js";

// One deduction line: a percentage of the gross salary, or an exact PKR
// amount. _id: false because it is only a small part of the salary, not a
// row of its own.
const deductionSchema = new mongoose.Schema(
  {
    mode: {
      type: String,
      enum: ["percent", "amount"],
      default: "amount",
    },
    value: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const salarySchema = new mongoose.Schema(
  {
    // A salary always belongs to one organization. We take this id from the
    // login token, never from the form, so one tenant can never read or
    // change the salaries of another one.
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
    // The monthly GROSS salary in PKR. The basic salary (65%), house rent
    // (25%) and utilities (10%) are counted from it, never saved.
    grossSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    // The four deductions of this employee. Each one starts at "0 PKR".
    deductions: {
      loan: { type: deductionSchema, default: () => ({}) },
      meal: { type: deductionSchema, default: () => ({}) },
      leave: { type: deductionSchema, default: () => ({}) },
      tax: { type: deductionSchema, default: () => ({}) },
    },
  },
  {
    // Mongoose adds createdAt and updatedAt automatically.
    timestamps: true,
  }
);

// Every employee can have only ONE salary structure.
//
// The service checks this too and answers with a friendly sentence, but
// the index is the real lock: two requests arriving at the very same moment
// cannot both slip through, because the database itself refuses the second
// one.
salarySchema.index({ organization: 1, employee: 1 }, { unique: true });

// The salary list is always read for one organization, newest first.
salarySchema.index({ organization: 1, createdAt: -1 });

export const Salary = mongoose.model<SalaryDocument>("Salary", salarySchema);
