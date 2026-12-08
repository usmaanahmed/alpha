// The small sums of the payroll. They do not touch the database, so the same
// functions are used by the salary page (to show what an employee earns) and
// by the monthly payroll (to make a payslip).
import type {
  AllowancePercents,
  DeductionSetting,
  SalaryBreakdown,
  SalaryDeductions,
} from "../types/payroll.types.js";

// Money is kept with two numbers after the point: 1234.567 -> 1234.57.
export function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

// 10% of 50,000 -> 5,000.
export function percentOf(amount: number, percent: number): number {
  return roundMoney((amount * percent) / 100);
}

// A deduction line that is missing or broken becomes "0 PKR".
// Old salaries were saved before the deductions existed, so they have none.
export function cleanDeduction(setting: DeductionSetting | undefined | null): DeductionSetting {
  if (!setting) {
    return { mode: "amount", value: 0 };
  }

  let mode: "percent" | "amount" = "amount";

  if (setting.mode === "percent") {
    mode = "percent";
  }

  const value = Number(setting.value) || 0;

  return { mode: mode, value: value };
}

// The same, for all four deduction lines at once.
export function cleanDeductions(deductions: SalaryDeductions | undefined | null): SalaryDeductions {
  if (!deductions) {
    return {
      loan: cleanDeduction(null),
      meal: cleanDeduction(null),
      leave: cleanDeduction(null),
      tax: cleanDeduction(null),
    };
  }

  return {
    loan: cleanDeduction(deductions.loan),
    meal: cleanDeduction(deductions.meal),
    leave: cleanDeduction(deductions.leave),
    tax: cleanDeduction(deductions.tax),
  };
}

// How many PKR one deduction line takes away.
// A percentage is always counted on the gross salary.
export function deductionAmount(setting: DeductionSetting, grossSalary: number): number {
  if (setting.mode === "percent") {
    return percentOf(grossSalary, setting.value);
  }

  return roundMoney(setting.value);
}

// The organization admin types the GROSS salary. It is always split the
// same way, in this order: basic, house rent, utilities.
export const BASIC_PERCENT = 65;

// In one year an employee can claim medical up to 1.5 x their gross salary.
export const MEDICAL_LIMIT_MULTIPLIER = 1.5;
export const HOUSE_RENT_PERCENT = 25;
export const UTILITIES_PERCENT = 10;

// The meal deduction (PKR) every new salary starts with. It is not in any
// form. To show it somewhere, import this variable.
export const DEFAULT_MEAL_DEDUCTION = 5000;

// Every amount of one salary, step by step.
//
//   basic      = gross x 65%
//   house rent = gross x 25%
//   utilities  = what is left of the gross (10%)
//   medical    = gross x 1.5                (yearly claim LIMIT, not paid in the salary)
//   eid bonus  = gross x eid bonus % (50%)  (only in the month it is given)
//   net        = gross + eid bonus - the deductions
export function calculateSalary(
  grossAmount: number,
  percents: AllowancePercents,
  deductions: SalaryDeductions,
  includeEidBonus: boolean
): SalaryBreakdown {
  const grossSalary = roundMoney(grossAmount);

  // 1. Split the gross salary. Utilities is "gross - basic - house rent"
  //    (not its own percentage) so the three parts always add up to the
  //    gross exactly, even after rounding.
  const basic = percentOf(grossSalary, BASIC_PERCENT);
  const houseRent = percentOf(grossSalary, HOUSE_RENT_PERCENT);
  const utilities = roundMoney(grossSalary - basic - houseRent);

  // 2. Medical is only the yearly limit the employee can claim (up to 1.5 x
  //    the gross). It is not added to the net salary.
  //    The eid bonus is a share of the GROSS salary (50% by default).
  const medical = roundMoney(grossSalary * MEDICAL_LIMIT_MULTIPLIER);

  let eidBonus = 0;

  if (includeEidBonus) {
    eidBonus = percentOf(grossSalary, percents.eidBonusPercent);
  }

  // 3. The deductions. A percentage is a share of the gross salary.
  const loan = deductionAmount(deductions.loan, grossSalary);
  const meal = deductionAmount(deductions.meal, grossSalary);
  const leave = deductionAmount(deductions.leave, grossSalary);
  const tax = deductionAmount(deductions.tax, grossSalary);
  const totalDeductions = roundMoney(loan + meal + leave + tax);

  // 4. What the employee takes home. It never goes below zero.
  let netSalary = roundMoney(grossSalary + eidBonus - totalDeductions);

  if (netSalary < 0) {
    netSalary = 0;
  }

  return {
    basicSalary: basic,
    houseRent: houseRent,
    utilities: utilities,
    grossSalary: grossSalary,
    medical: medical,
    eidBonus: eidBonus,
    loan: loan,
    meal: meal,
    leave: leave,
    tax: tax,
    totalDeductions: totalDeductions,
    netSalary: netSalary,
  };
}
