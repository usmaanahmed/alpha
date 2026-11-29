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

// Every amount of one salary, step by step.
//
//   house rent = basic x house rent %
//   utilities  = basic x utilities %
//   gross      = basic + house rent + utilities
//   medical    = basic x medical %          (paid on top of the gross)
//   eid bonus  = basic x eid bonus %        (only in the month it is given)
//   net        = gross + medical + eid bonus - the deductions
export function calculateSalary(
  basicSalary: number,
  percents: AllowancePercents,
  deductions: SalaryDeductions,
  includeEidBonus: boolean
): SalaryBreakdown {
  const basic = roundMoney(basicSalary);

  // 1. The allowances, each one a share of the basic salary.
  const houseRent = percentOf(basic, percents.houseRentPercent);
  const utilities = percentOf(basic, percents.utilitiesPercent);
  const medical = percentOf(basic, percents.medicalPercent);

  let eidBonus = 0;

  if (includeEidBonus) {
    eidBonus = percentOf(basic, percents.eidBonusPercent);
  }

  // 2. The gross salary is the basic with the house rent and the utilities.
  const grossSalary = roundMoney(basic + houseRent + utilities);

  // 3. The deductions. A percentage is a share of the gross salary.
  const loan = deductionAmount(deductions.loan, grossSalary);
  const meal = deductionAmount(deductions.meal, grossSalary);
  const leave = deductionAmount(deductions.leave, grossSalary);
  const tax = deductionAmount(deductions.tax, grossSalary);
  const totalDeductions = roundMoney(loan + meal + leave + tax);

  // 4. What the employee takes home. It never goes below zero.
  let netSalary = roundMoney(grossSalary + medical + eidBonus - totalDeductions);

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
