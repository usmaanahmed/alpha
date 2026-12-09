// Everything the payroll screens need: the shapes the server sends, the
// labels of the deduction lines, and the small sums the salary form uses for
// its live preview.

// "percent" -> a share of the gross salary, "amount" -> exact PKR.
export type DeductionMode = "percent" | "amount";

export interface DeductionSetting {
  mode: DeductionMode;
  value: number;
}

export interface SalaryDeductions {
  loan: DeductionSetting;
  meal: DeductionSetting;
  leave: DeductionSetting;
  tax: DeductionSetting;
}

export type DeductionKey = "loan" | "meal" | "leave" | "tax";

// The four deduction lines, in the order they are shown everywhere.
export const DEDUCTION_LINES: { key: DeductionKey; label: string }[] = [
  { key: "loan", label: "Loan installment" },
  { key: "meal", label: "Meal deduction" },
  { key: "leave", label: "Leave deduction" },
  { key: "tax", label: "Tax" },
];

// A salary with no deduction at all: every line is "0 PKR".
export const EMPTY_DEDUCTIONS: SalaryDeductions = {
  loan: { mode: "amount", value: 0 },
  meal: { mode: "amount", value: 0 },
  leave: { mode: "amount", value: 0 },
  tax: { mode: "amount", value: 0 },
};

// The payroll settings of the organization.
export interface PayrollSettings {
  medicalPercent: number;
  eidBonusPercent: number;
  lateDaysPerDayOff: number;
  annualLeaveType: string | null;
}

// What GET /api/payroll/settings sends: the settings, the leave types for
// the dropdown, and the name of the leave type really used for half days.
export interface PayrollSettingsResponse {
  settings: PayrollSettings;
  leaveTypes: { _id: string; name: string; daysPerYear: number }[];
  usedLeaveTypeName: string;
}

// Every amount of one salary, counted by the server.
export interface SalaryBreakdown {
  basicSalary: number;
  houseRent: number;
  utilities: number;
  grossSalary: number;
  medical: number;
  eidBonus: number;
  loan: number;
  meal: number;
  leave: number;
  tax: number;
  totalDeductions: number;
  netSalary: number;
}

// The employee a payslip belongs to.
export interface PayslipEmployee {
  _id: string;
  name: string;
  email: string;
  photo: string;
  designation: string;
  status: "active" | "inactive";
}

export interface PayslipDeduction {
  mode: DeductionMode;
  value: number;
  amount: number;
}

// One fine of a payslip, with the reason why it was given.
export interface PayslipFine {
  reason: string;
  amount: number;
}

export type PayslipStatus = "draft" | "paid";

// The payslip of one employee for one month.
export interface Payslip {
  _id: string;
  employee: PayslipEmployee | null;
  year: number;
  month: number;
  status: PayslipStatus;
  paidAt: string | null;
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
  // Approved medical claims of the month, paid back with the salary.
  // Payslips made before this feature do not have it.
  medicalClaim?: number;
  deductions: {
    loan: PayslipDeduction;
    meal: PayslipDeduction;
    leave: PayslipDeduction;
    tax: PayslipDeduction;
  };
  // The loan installment of this month. The loan deduction can be lower when
  // the employee pays less.
  loanDue: number;
  daysInMonth: number;
  perDaySalary: number;
  lateDays: number;
  lateDaysPerDayOff: number;
  lateDayOffs: number;
  lateDeduction: number;
  halfDays: number;
  leaveTypeName: string;
  leaveDaysTaken: number;
  unpaidHalfDayDays: number;
  halfDayDeduction: number;
  absentDays: number;
  absentDeduction: number;
  fines: PayslipFine[];
  fineTotal: number;
  totalDeductions: number;
  netSalary: number;
  createdAt: string;
  updatedAt: string;
}

export const PAYSLIP_STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "paid", label: "Paid" },
];

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// 2026, 11 -> "November 2026"
export function monthLabel(year: number, month: number) {
  return MONTH_NAMES[month - 1] + " " + year;
}

// ---------------------------------------------------------------------------
// The sums for the live preview of the salary form.
//
// They are the twin of server/src/utils/payrollMath.util.ts. The server
// always counts again when it saves, so this is only for the eyes.
// ---------------------------------------------------------------------------
function roundMoney(amount: number) {
  return Math.round(amount * 100) / 100;
}

function percentOf(amount: number, percent: number) {
  return roundMoney((amount * percent) / 100);
}

// How many PKR one deduction line takes. A percentage is of the gross salary.
// An empty box (NaN) counts as 0.
export function deductionAmount(setting: DeductionSetting, grossSalary: number) {
  const value = isNaN(setting.value) ? 0 : setting.value;

  if (setting.mode === "percent") {
    return percentOf(grossSalary, value);
  }

  return roundMoney(value);
}

// The admin types the gross salary. It is always split in this order.
export const BASIC_PERCENT = 65;
export const HOUSE_RENT_PERCENT = 25;
export const UTILITIES_PERCENT = 10;

// basic      = gross x 65%
// house rent = gross x 25%
// utilities  = what is left of the gross (10%)
//
// Utilities is "gross - basic - house rent", so the three parts always add
// up to the gross exactly, even after rounding. An empty box (NaN) is 0.
export function splitGross(grossAmount: number) {
  const gross = isNaN(grossAmount) ? 0 : roundMoney(grossAmount);
  const basic = percentOf(gross, BASIC_PERCENT);
  const houseRent = percentOf(gross, HOUSE_RENT_PERCENT);
  const utilities = roundMoney(gross - basic - houseRent);

  return { gross: gross, basic: basic, houseRent: houseRent, utilities: utilities };
}

// net = gross - deductions   (no eid bonus in a normal month)
export function calculateSalary(
  grossAmount: number,
  deductions: SalaryDeductions
): SalaryBreakdown {
  const parts = splitGross(grossAmount);
  const grossSalary = parts.gross;
  const basic = parts.basic;
  const houseRent = parts.houseRent;
  const utilities = parts.utilities;
  // Medical is only the yearly claim limit (up to 1.5 x gross), not paid in the salary.
  const medical = roundMoney(grossSalary * 1.5);

  const loan = deductionAmount(deductions.loan, grossSalary);
  const meal = deductionAmount(deductions.meal, grossSalary);
  const leave = deductionAmount(deductions.leave, grossSalary);
  const tax = deductionAmount(deductions.tax, grossSalary);
  const totalDeductions = roundMoney(loan + meal + leave + tax);

  let netSalary = roundMoney(grossSalary - totalDeductions);

  if (netSalary < 0) {
    netSalary = 0;
  }

  return {
    basicSalary: basic,
    houseRent: houseRent,
    utilities: utilities,
    grossSalary: grossSalary,
    medical: medical,
    eidBonus: 0,
    loan: loan,
    meal: meal,
    leave: leave,
    tax: tax,
    totalDeductions: totalDeductions,
    netSalary: netSalary,
  };
}

// "5% of gross" or "PKR 5,000", the way a deduction was set.
export function describeDeduction(setting: DeductionSetting) {
  if (setting.mode === "percent") {
    return setting.value + "% of gross";
  }

  return "Fixed amount";
}
