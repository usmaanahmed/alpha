import type mongoose from "mongoose";
import type {
  SalaryBreakdown,
  SalaryDeductions,
} from "../../types/payroll.types.js";

// What the "create salary" and "edit salary" form sends.
//
// Only the gross salary and the deductions are typed by hand. The gross is
// split into basic (65%), house rent (25%) and utilities (10%). Medical and
// the eid bonus are percentages of the basic from the payroll settings.
export interface SalaryInput {
  employeeId: string;
  grossSalary: number;
  deductions: SalaryDeductions;
}

export interface SalaryDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  grossSalary: number;
  deductions: SalaryDeductions;
  createdAt: Date;
  updatedAt: Date;
}

// These employee fields are included when a salary is displayed.
export interface SalaryEmployee {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  photo: string;
  designation: string;
  status: string;
}

// One salary as it is read from the database (lean), with the employee
// filled in. A deleted employee can leave a salary with employee set to null.
export interface SalaryRow {
  _id: mongoose.Types.ObjectId;
  organization: mongoose.Types.ObjectId;
  employee: SalaryEmployee | null;
  grossSalary: number;
  deductions: SalaryDeductions;
  createdAt: Date;
  updatedAt: Date;
}

// What the React side receives: the salary, plus every amount already
// counted with the percentages of the organization.
export interface SalaryDetails extends SalaryRow {
  breakdown: SalaryBreakdown;
}

export interface SalaryResult {
  status: "success" | "not_found" | "invalid";
  message: string;
  salary?: SalaryDetails | null;
}

export interface SalaryListOptions {
  search: string;
  sortBy: string;
  sortOrder: string;
}

// Optional query fields are added only when their filters are used.
export interface SalaryFilter {
  organization: string;
  employee?: { $in: mongoose.Types.ObjectId[] };
}
