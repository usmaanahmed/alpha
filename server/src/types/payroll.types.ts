// The shapes that both the salary module and the payroll module use.
//
// A salary structure and a monthly payslip are counted with the same rules,
// so their building blocks live here once instead of twice.

// How a deduction is written by the organization:
//   "percent" -> a share of the gross salary, for example 5 means 5%
//   "amount"  -> an exact amount in PKR, for example 5000
export type DeductionMode = "percent" | "amount";

// One deduction line as the organization sets it.
export interface DeductionSetting {
  mode: DeductionMode;
  value: number;
}

// The four deductions an organization can set for one employee.
export interface SalaryDeductions {
  loan: DeductionSetting;
  meal: DeductionSetting;
  leave: DeductionSetting;
  tax: DeductionSetting;
}

// The allowance percentages. Both are a share of the BASIC salary, and they
// are set once for the whole organization. House rent and utilities are not
// here, because they are a fixed part of the gross salary (25% and 10%).
export interface AllowancePercents {
  medicalPercent: number;
  eidBonusPercent: number;
}

// The payroll settings of one organization.
export interface PayrollSettingsValues {
  medicalPercent: number;
  eidBonusPercent: number;
  // How many late arrivals of one month cost one day of salary (3 by default).
  lateDaysPerDayOff: number;
  // The leave type a half day is taken from ("Annual Leave"). null means
  // "find the leave type whose name has the word annual in it".
  annualLeaveType: string | null;
}

// Every amount of one salary, already counted.
export interface SalaryBreakdown {
  // 65% of the gross
  basicSalary: number;
  // 25% of the gross
  houseRent: number;
  // 10% of the gross
  utilities: number;
  // The amount the organization admin typed
  grossSalary: number;
  medical: number;
  eidBonus: number;
  loan: number;
  meal: number;
  leave: number;
  tax: number;
  totalDeductions: number;
  // gross + medical + eid bonus - every deduction
  netSalary: number;
}
