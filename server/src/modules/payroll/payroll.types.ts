import type mongoose from "mongoose";
import type {
  DeductionMode,
  SalaryDeductions,
} from "../../types/payroll.types.js";

// ---------------------------------------------------------------------------
// Payroll settings (one row per organization)
// ---------------------------------------------------------------------------
export interface PayrollSettingDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  medicalPercent: number;
  eidBonusPercent: number;
  lateDaysPerDayOff: number;
  annualLeaveType: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

// What the settings form sends. An empty annualLeaveType means "find the
// leave type with the word annual in its name by yourself".
export interface PayrollSettingsInput {
  medicalPercent: number;
  eidBonusPercent: number;
  lateDaysPerDayOff: number;
  annualLeaveType: string;
}

// ---------------------------------------------------------------------------
// Payslip (one row per employee per month)
// ---------------------------------------------------------------------------
export type PayslipStatus = "draft" | "paid";

// One deduction line of a payslip: how it was set, and the PKR it took.
export interface PayslipDeduction {
  mode: DeductionMode;
  value: number;
  amount: number;
}

// One fine of a payslip, with the reason why the employee got it.
export interface PayslipFine {
  reason: string;
  amount: number;
}

export interface PayslipDeductions {
  loan: PayslipDeduction;
  meal: PayslipDeduction;
  leave: PayslipDeduction;
  tax: PayslipDeduction;
}

// Every number of a payslip. The payslip keeps its own copy of all of them,
// so changing a salary or the settings later never changes an old payslip.
export interface PayslipNumbers {
  basicSalary: number;
  houseRentPercent: number;
  houseRent: number;
  utilitiesPercent: number;
  utilities: number;
  grossSalary: number;
  medicalPercent: number;
  medical: number;
  eidBonusPercent: number;
  includeEidBonus: boolean;
  eidBonus: number;
  // The approved medical claims of this month, added to the net salary.
  medicalClaim: number;
  deductions: PayslipDeductions;
  // The loan installment of this month, counted from the loans. The loan
  // deduction above is this amount, unless the admin typed another one.
  loanDue: number;
  daysInMonth: number;
  perDaySalary: number;
  lateDays: number;
  lateDaysPerDayOff: number;
  lateDayOffs: number;
  lateDeduction: number;
  halfDays: number;
  leaveDaysTaken: number;
  unpaidHalfDayDays: number;
  halfDayDeduction: number;
  absentDays: number;
  absentDeduction: number;
  fines: PayslipFine[];
  fineTotal: number;
  totalDeductions: number;
  netSalary: number;
}

export interface PayslipDocument extends mongoose.Document, PayslipNumbers {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  year: number;
  month: number;
  status: PayslipStatus;
  paidAt: Date | null;
  // The leave balance the half days were taken from, so the days can be
  // given back when the payslip is made again or deleted.
  leaveBalance: mongoose.Types.ObjectId | null;
  leaveTypeName: string;
  createdAt: Date;
  updatedAt: Date;
}

// Everything the calculation needs to count one payslip.
export interface PayslipCalculationInput {
  // The basic salary, house rent and utilities are counted from this.
  grossSalary: number;
  medicalPercent: number;
  eidBonusPercent: number;
  includeEidBonus: boolean;
  medicalClaim: number;
  deductions: SalaryDeductions;
  loanDue: number;
  daysInMonth: number;
  lateDays: number;
  lateDaysPerDayOff: number;
  halfDays: number;
  leaveDaysTaken: number;
  absentDays: number;
  // null means "count it: absent days x one day of salary".
  // A number is an amount the admin typed.
  absentDeduction: number | null;
  fines: PayslipFine[];
}

// What the attendance of one employee says about one month.
export interface AttendanceCounts {
  lateDays: number;
  halfDays: number;
  absentDays: number;
}

// The "Generate payroll" form.
export interface GeneratePayrollInput {
  year: number;
  month: number;
  includeEidBonus: boolean;
}

// The "Edit payslip" form. Only a draft payslip can be changed.
export interface PayslipUpdateInput {
  deductions: SalaryDeductions;
  includeEidBonus: boolean;
  absentDeduction: number;
  fines: PayslipFine[];
}

// The employee fields shown next to a payslip.
export interface PayslipEmployee {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  photo: string;
  designation: string;
  status: string;
}

export interface ServiceResult {
  status: "success" | "not_found" | "invalid";
  message: string;
  data?: unknown;
}
