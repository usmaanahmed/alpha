// The rules of the monthly payroll.
//
// How one payslip is counted:
//
//   1. The salary structure gives the gross salary and the four deductions
//      (loan, meal, leave, tax), each one a percentage or an exact PKR amount.
//   2. The gross is split: basic 65%, house rent 25%, utilities 10%.
//      The payroll settings give the medical and eid bonus percentages,
//      which are paid on top of the gross (a share of the basic).
//   3. The attendance of the month gives two more deductions:
//         - late arrival: every 3 late days (check in after 09:30) cost one
//           day of salary. The "3" is a setting.
//         - half day: every half day takes 0.5 day from the annual leave.
//           Only when the annual leave is used up, the rest is taken from
//           the salary.
//         - absent: every day the HR / admin marked absent costs one day of
//           salary. The admin can edit this amount on a draft payslip.
//   4. Fines (each with a reason) are taken from the salary too.
//   5. The medical claims approved for that month are added to the payslip.
//   6. net = gross + eid bonus + medical claims - every deduction
import mongoose from "mongoose";
import * as repository from "./payroll.repository.js";
import * as leaveRepository from "../leave/leave.repository.js";
import * as loanService from "../loan/loan.service.js";
import { readPayrollSettings } from "../../utils/payrollSettings.util.js";
import {
  calculateSalary,
  cleanDeductions,
  deductionAmount,
  roundMoney,
  HOUSE_RENT_PERCENT,
  UTILITIES_PERCENT,
} from "../../utils/payrollMath.util.js";
import type { PayrollSettingsValues } from "../../types/payroll.types.js";
import type { LeaveTypeDocument } from "../leaveType/leaveType.model.js";
import type {
  AttendanceCounts,
  GeneratePayrollInput,
  PayrollSettingsInput,
  PayslipCalculationInput,
  PayslipDocument,
  PayslipFine,
  PayslipNumbers,
  PayslipUpdateInput,
  ServiceResult,
} from "./payroll.types.js";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// 2026, 11 -> "November 2026"
function monthLabel(year: number, month: number) {
  return MONTH_NAMES[month - 1] + " " + year;
}

// ---------------------------------------------------------------------------
// The calculation of one payslip
// ---------------------------------------------------------------------------
// It only counts, it never reads or writes the database. Making a payslip
// and editing a draft both call it, so the two can never count differently.
function calculatePayslip(input: PayslipCalculationInput): PayslipNumbers {
  // 1. The normal salary: allowances, gross, and the four set deductions.
  const salary = calculateSalary(
    input.grossSalary,
    {
      medicalPercent: input.medicalPercent,
      eidBonusPercent: input.eidBonusPercent,
    },
    input.deductions,
    input.includeEidBonus
  );

  // 2. The price of one day off is the gross salary shared by the days of
  //    this month (28, 29, 30 or 31).
  const perDaySalary = roundMoney(salary.grossSalary / input.daysInMonth);

  // 3. Late arrivals: 7 late days with "3 per day off" -> 2 days off.
  //    Math.floor throws away the part that is not a full group of 3.
  let lateDayOffs = 0;

  if (input.lateDaysPerDayOff > 0) {
    lateDayOffs = Math.floor(input.lateDays / input.lateDaysPerDayOff);
  }

  const lateDeduction = roundMoney(lateDayOffs * perDaySalary);

  // 4. Half days: each one needs half a day of leave. What the annual leave
  //    already covered costs nothing, the rest is taken from the salary.
  const halfDayLeaveNeeded = input.halfDays * 0.5;
  let unpaidHalfDayDays = halfDayLeaveNeeded - input.leaveDaysTaken;

  if (unpaidHalfDayDays < 0) {
    unpaidHalfDayDays = 0;
  }

  const halfDayDeduction = roundMoney(unpaidHalfDayDays * perDaySalary);

  // 5. Absent days (marked by the HR / admin): one day of salary for each.
  //    The admin may type another amount, and then that amount is used.
  let absentDeduction = roundMoney(input.absentDays * perDaySalary);

  if (input.absentDeduction !== null) {
    absentDeduction = roundMoney(input.absentDeduction);
  }

  // 6. Fines: every fine has its own reason and amount.
  let fineTotal = 0;

  for (const fine of input.fines) {
    fineTotal = fineTotal + fine.amount;
  }

  fineTotal = roundMoney(fineTotal);

  // 7. Every deduction together, and what is left for the employee.
  const totalDeductions = roundMoney(
    salary.totalDeductions + lateDeduction + halfDayDeduction + absentDeduction + fineTotal
  );

  // The approved medical claims are paid back to the employee on top.
  const medicalClaim = roundMoney(input.medicalClaim);

  let netSalary = roundMoney(
    salary.grossSalary + salary.eidBonus + medicalClaim - totalDeductions
  );

  if (netSalary < 0) {
    netSalary = 0;
  }

  return {
    basicSalary: salary.basicSalary,
    houseRentPercent: HOUSE_RENT_PERCENT,
    houseRent: salary.houseRent,
    utilitiesPercent: UTILITIES_PERCENT,
    utilities: salary.utilities,
    grossSalary: salary.grossSalary,
    medicalPercent: input.medicalPercent,
    // Medical is a yearly claim limit, not part of the monthly payslip.
    medical: 0,
    eidBonusPercent: input.eidBonusPercent,
    includeEidBonus: input.includeEidBonus,
    eidBonus: salary.eidBonus,
    medicalClaim: medicalClaim,
    deductions: {
      loan: {
        mode: input.deductions.loan.mode,
        value: input.deductions.loan.value,
        amount: deductionAmount(input.deductions.loan, salary.grossSalary),
      },
      meal: {
        mode: input.deductions.meal.mode,
        value: input.deductions.meal.value,
        amount: deductionAmount(input.deductions.meal, salary.grossSalary),
      },
      leave: {
        mode: input.deductions.leave.mode,
        value: input.deductions.leave.value,
        amount: deductionAmount(input.deductions.leave, salary.grossSalary),
      },
      tax: {
        mode: input.deductions.tax.mode,
        value: input.deductions.tax.value,
        amount: deductionAmount(input.deductions.tax, salary.grossSalary),
      },
    },
    loanDue: input.loanDue,
    daysInMonth: input.daysInMonth,
    perDaySalary: perDaySalary,
    lateDays: input.lateDays,
    lateDaysPerDayOff: input.lateDaysPerDayOff,
    lateDayOffs: lateDayOffs,
    lateDeduction: lateDeduction,
    halfDays: input.halfDays,
    leaveDaysTaken: input.leaveDaysTaken,
    unpaidHalfDayDays: unpaidHalfDayDays,
    halfDayDeduction: halfDayDeduction,
    absentDays: input.absentDays,
    absentDeduction: absentDeduction,
    fines: input.fines,
    fineTotal: fineTotal,
    totalDeductions: totalDeductions,
    netSalary: netSalary,
  };
}

// ---------------------------------------------------------------------------
// Small helpers for the generation
// ---------------------------------------------------------------------------
// One attendance row, with only the fields we read.
interface AttendanceRow {
  employee: mongoose.Types.ObjectId;
  status: string;
  isLate?: boolean;
}

// Count, for every employee, the late days, the half days and the absent
// days of the month. The answer is keyed by the employee id.
function countAttendance(rows: AttendanceRow[]) {
  const counts: Record<string, AttendanceCounts> = {};

  for (const row of rows) {
    const employeeId = String(row.employee);

    if (!counts[employeeId]) {
      counts[employeeId] = { lateDays: 0, halfDays: 0, absentDays: 0 };
    }

    if (row.isLate === true) {
      counts[employeeId].lateDays = counts[employeeId].lateDays + 1;
    }

    if (row.status === "half_day") {
      counts[employeeId].halfDays = counts[employeeId].halfDays + 1;
    }

    if (row.status === "absent") {
      counts[employeeId].absentDays = counts[employeeId].absentDays + 1;
    }
  }

  return counts;
}

// The leave type half days are taken from: the one chosen in the settings,
// otherwise the one with "annual" in its name. null when there is none.
async function findAnnualLeaveType(organizationId: string, settings: PayrollSettingsValues) {
  if (settings.annualLeaveType) {
    const chosen = await repository.findLeaveTypeById(organizationId, settings.annualLeaveType);

    if (chosen) {
      return chosen;
    }
  }

  return repository.findAnnualLeaveTypeByName(organizationId);
}

// Take the half days of one employee from their annual leave balance.
//
// Each half day needs 0.5 day. We take only what is still free in the
// balance: with 1 free day and 3 half days (1.5 days needed) we take 1 day,
// and the other 0.5 day is later taken from the salary.
async function takeHalfDaysFromLeave(
  organizationId: string,
  employeeId: string,
  leaveType: LeaveTypeDocument | null,
  year: number,
  halfDays: number
) {
  if (!leaveType || halfDays === 0) {
    return { balanceId: null, daysTaken: 0 };
  }

  // The balance row of that year, made now if the employee never had one.
  let balance = await leaveRepository.findExistingBalance(organizationId, employeeId, leaveType, year);

  if (!balance) {
    balance = await leaveRepository.insertLeaveBalance(organizationId, employeeId, leaveType, year);
  }

  const needed = halfDays * 0.5;
  const free = balance.allocated - balance.used;
  let daysTaken = needed;

  if (free < needed) {
    daysTaken = free;
  }

  if (daysTaken < 0) {
    daysTaken = 0;
  }

  if (daysTaken > 0) {
    balance.used = balance.used + daysTaken;
    await repository.saveLeaveBalance(balance);
  }

  return { balanceId: String(balance._id), daysTaken: daysTaken };
}

// A draft that is made again, or deleted, gives its leave days back first,
// otherwise the same half days would be taken from the leave twice.
async function giveBackLeaveDays(payslip: PayslipDocument) {
  if (!payslip.leaveBalance || payslip.leaveDaysTaken <= 0) {
    return;
  }

  const balance = await repository.findLeaveBalanceById(String(payslip.leaveBalance));

  if (!balance) {
    return;
  }

  let used = balance.used - payslip.leaveDaysTaken;

  if (used < 0) {
    used = 0;
  }

  balance.used = used;
  await repository.saveLeaveBalance(balance);
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
// GET /api/payroll/settings
// The settings, plus the leave types for the "annual leave" dropdown.
export async function getSettings(organizationId: string) {
  const settings = await readPayrollSettings(organizationId);
  const leaveTypes = await repository.findLeaveTypes(organizationId);

  // The leave type that is really used right now, so the form can say it
  // even when the admin left the dropdown on "find it by the name".
  const annualLeaveType = await findAnnualLeaveType(organizationId, settings);
  let usedLeaveTypeName = "";

  if (annualLeaveType) {
    usedLeaveTypeName = annualLeaveType.name;
  }

  return {
    settings: settings,
    leaveTypes: leaveTypes,
    usedLeaveTypeName: usedLeaveTypeName,
  };
}

// PUT /api/payroll/settings
export async function updateSettings(
  organizationId: string,
  input: PayrollSettingsInput
): Promise<ServiceResult> {
  let annualLeaveTypeId: string | null = null;

  // A chosen leave type must belong to this organization.
  if (input.annualLeaveType) {
    if (!mongoose.isValidObjectId(input.annualLeaveType)) {
      return { status: "invalid", message: "Please choose a valid leave type" };
    }

    const leaveType = await repository.findLeaveTypeById(organizationId, input.annualLeaveType);

    if (!leaveType) {
      return { status: "invalid", message: "Please choose a leave type of your organization" };
    }

    annualLeaveTypeId = String(leaveType._id);
  }

  await repository.saveSettings(organizationId, input, annualLeaveTypeId);
  const result = await getSettings(organizationId);

  return {
    status: "success",
    message: "Payroll settings saved",
    data: result,
  };
}

// GET /api/payroll?year=2026&month=11
export async function getPayslips(organizationId: string, year: number, month: number) {
  return repository.findPayslipsOfMonth(organizationId, year, month);
}

// GET /api/payroll/:id
export async function getPayslip(organizationId: string, payslipId: string): Promise<ServiceResult> {
  const payslip = await repository.findPayslipDetails(organizationId, payslipId);

  if (!payslip) {
    return { status: "not_found", message: "Payslip not found" };
  }

  return { status: "success", message: "", data: payslip };
}

// POST /api/payroll/generate
// Make the payslips of one month for every active employee with a salary.
//
// - An employee without a payslip for that month gets a new draft.
// - A draft that is already there is counted again from the fresh salary,
//   settings and attendance (any change typed on that draft is replaced).
// - A paid payslip is final and is never touched.
//
// The optional third value is only used by the test seed: when it is given,
// only these employees get a payslip. The normal screen never sends it.
export async function generatePayroll(
  organizationId: string,
  input: GeneratePayrollInput,
  onlyEmployeeIds?: string[]
): Promise<ServiceResult> {
  // A month that has not started yet has no attendance to count.
  const now = new Date();
  const thisMonthNumber = now.getFullYear() * 12 + (now.getMonth() + 1);
  const chosenMonthNumber = input.year * 12 + input.month;

  if (chosenMonthNumber > thisMonthNumber) {
    return {
      status: "invalid",
      message: "You cannot make the payroll of a month that has not started yet",
    };
  }

  const salaries = await repository.findSalariesWithEmployee(organizationId);

  if (salaries.length === 0) {
    return {
      status: "invalid",
      message: "No employee has a salary structure yet. Add the salaries first.",
    };
  }

  const settings = await readPayrollSettings(organizationId);
  const leaveType = await findAnnualLeaveType(organizationId, settings);

  // The month goes from its first day up to (but not including) the first
  // day of the next month, with days saved as midnight UTC like the
  // attendance does. Date.UTC(2026, 12, 1) is January 2027 by itself.
  const firstDay = new Date(Date.UTC(input.year, input.month - 1, 1));
  const firstDayOfNextMonth = new Date(Date.UTC(input.year, input.month, 1));
  const oneDay = 24 * 60 * 60 * 1000;
  const daysInMonth = Math.round((firstDayOfNextMonth.getTime() - firstDay.getTime()) / oneDay);

  const attendanceRows = await repository.findMonthAttendance(organizationId, firstDay, firstDayOfNextMonth);
  const countsByEmployee = countAttendance(attendanceRows);

  // The approved medical claims of the month, added up for every employee.
  const medicalRows = await repository.findApprovedMedicalClaims(organizationId, firstDay, firstDayOfNextMonth);
  const medicalByEmployee: Record<string, number> = {};

  for (const claim of medicalRows) {
    const claimEmployeeId = String(claim.employee);

    if (!medicalByEmployee[claimEmployeeId]) {
      medicalByEmployee[claimEmployeeId] = 0;
    }

    medicalByEmployee[claimEmployeeId] = medicalByEmployee[claimEmployeeId] + claim.amount;
  }

  let createdCount = 0;
  let updatedCount = 0;
  let paidCount = 0;

  for (const salary of salaries) {
    // A salary of a removed or inactive employee gets no payslip.
    if (!salary.employee || salary.employee.status !== "active") {
      continue;
    }

    const employeeId = String(salary.employee._id);

    if (onlyEmployeeIds && !onlyEmployeeIds.includes(employeeId)) {
      continue;
    }

    const existing = await repository.findPayslipOfMonth(organizationId, employeeId, input.year, input.month);

    if (existing && existing.status === "paid") {
      paidCount = paidCount + 1;
      continue;
    }

    // The old draft gives its leave days back before we count again.
    if (existing) {
      await giveBackLeaveDays(existing);
    }

    let counts = countsByEmployee[employeeId];

    if (!counts) {
      counts = { lateDays: 0, halfDays: 0, absentDays: 0 };
    }

    const leave = await takeHalfDaysFromLeave(
      organizationId,
      employeeId,
      leaveType,
      input.year,
      counts.halfDays
    );

    // The loan deduction is NOT taken from the salary structure. It is the
    // installment the employee's loans ask for in this month (0 if none).
    const loanDues = await loanService.findLoanDuesForMonth(
      organizationId,
      employeeId,
      input.year,
      input.month
    );
    const loanDue = loanService.totalLoanDue(loanDues);

    const existingFines: PayslipFine[] = [];

    if (existing) {
      for (const fine of existing.fines) {
        existingFines.push({ reason: fine.reason, amount: fine.amount });
      }
    }

    const deductions = cleanDeductions(salary.deductions);
    deductions.loan = { mode: "amount", value: loanDue };

    // The meal deduction can change from month to month. A draft of an OLDER
    // month keeps the meal amount it already has, so changing the salary now
    // does not rewrite the past. Only this month (or a new payslip) takes the
    // meal deduction from the salary structure.
    if (existing && chosenMonthNumber < thisMonthNumber) {
      deductions.meal = {
        mode: existing.deductions.meal.mode,
        value: existing.deductions.meal.value,
      };
    }

    const numbers = calculatePayslip({
      grossSalary: salary.grossSalary,
      medicalPercent: settings.medicalPercent,
      eidBonusPercent: settings.eidBonusPercent,
      includeEidBonus: input.includeEidBonus,
      medicalClaim: medicalByEmployee[employeeId] || 0,
      deductions: deductions,
      loanDue: loanDue,
      daysInMonth: daysInMonth,
      lateDays: counts.lateDays,
      lateDaysPerDayOff: settings.lateDaysPerDayOff,
      halfDays: counts.halfDays,
      leaveDaysTaken: leave.daysTaken,
      absentDays: counts.absentDays,
      // null: count it from the absent days.
      absentDeduction: null,
      // Fines are typed by the admin, so counting again keeps them.
      fines: existingFines,
    });

    let leaveTypeName = "";

    if (leaveType) {
      leaveTypeName = leaveType.name;
    }

    await repository.upsertPayslip(
      organizationId,
      employeeId,
      input.year,
      input.month,
      numbers,
      leave.balanceId,
      leaveTypeName
    );

    if (existing) {
      updatedCount = updatedCount + 1;
    } else {
      createdCount = createdCount + 1;
    }
  }

  // A short sentence of what happened, for the toast.
  let message = "Payroll of " + monthLabel(input.year, input.month) + ": ";
  message = message + createdCount + " new, " + updatedCount + " updated";

  if (paidCount > 0) {
    message = message + ", " + paidCount + " already paid (not changed)";
  }

  return {
    status: "success",
    message: message,
    data: { created: createdCount, updated: updatedCount, paid: paidCount },
  };
}

// PUT /api/payroll/:id
// Change the deductions or the eid bonus of one draft payslip, for example
// to write this month's leave deduction.
export async function updatePayslip(
  organizationId: string,
  payslipId: string,
  input: PayslipUpdateInput
): Promise<ServiceResult> {
  const payslip = await repository.findPayslipById(organizationId, payslipId);

  if (!payslip) {
    return { status: "not_found", message: "Payslip not found" };
  }

  if (payslip.status === "paid") {
    return { status: "invalid", message: "A paid payslip cannot be changed" };
  }

  // The loan deduction is always an exact PKR amount: what the employee
  // really pays this month. It may be lower (or higher) than the installment.
  const loanAmount = deductionAmount(input.deductions.loan, payslip.grossSalary);
  const loanDues = await loanService.findLoanDuesForMonth(
    organizationId,
    String(payslip.employee),
    payslip.year,
    payslip.month
  );

  // Check now that the amount can be shared between the loans, so the admin
  // sees the problem while editing and not when marking the payslip paid.
  const split = loanService.splitLoanPayment(loanDues, loanAmount);

  if (split.message !== "") {
    return { status: "invalid", message: split.message };
  }

  const deductions = {
    loan: { mode: "amount" as const, value: loanAmount },
    meal: input.deductions.meal,
    leave: input.deductions.leave,
    tax: input.deductions.tax,
  };

  // Everything else stays as it was counted when the payslip was made.
  const numbers = calculatePayslip({
    grossSalary: payslip.grossSalary,
    medicalPercent: payslip.medicalPercent,
    eidBonusPercent: payslip.eidBonusPercent,
    includeEidBonus: input.includeEidBonus,
    // Editing a draft keeps the medical amount counted at generation.
    medicalClaim: payslip.medicalClaim || 0,
    deductions: deductions,
    loanDue: loanService.totalLoanDue(loanDues),
    daysInMonth: payslip.daysInMonth,
    lateDays: payslip.lateDays,
    lateDaysPerDayOff: payslip.lateDaysPerDayOff,
    halfDays: payslip.halfDays,
    leaveDaysTaken: payslip.leaveDaysTaken,
    absentDays: payslip.absentDays,
    absentDeduction: input.absentDeduction,
    fines: input.fines,
  });

  await repository.updatePayslipNumbers(organizationId, payslipId, numbers);
  const saved = await repository.findPayslipDetails(organizationId, payslipId);

  return { status: "success", message: "Payslip updated", data: saved };
}

// PATCH /api/payroll/:id/paid
// The salary was given to the employee. From now on the payslip is final.
export async function markPaid(organizationId: string, payslipId: string): Promise<ServiceResult> {
  const payslip = await repository.findPayslipById(organizationId, payslipId);

  if (!payslip) {
    return { status: "not_found", message: "Payslip not found" };
  }

  if (payslip.status === "paid") {
    return { status: "invalid", message: "This payslip is already paid" };
  }

  // The loan money of this payslip is saved as collected installments, so
  // the loan pages show it as paid. We check first, then save, so a problem
  // never leaves a half-paid payslip.
  const loanDues = await loanService.findLoanDuesForMonth(
    organizationId,
    String(payslip.employee),
    payslip.year,
    payslip.month
  );
  const split = loanService.splitLoanPayment(loanDues, payslip.deductions.loan.amount);

  if (split.message !== "") {
    return {
      status: "invalid",
      message: split.message + ". Edit the payslip loan amount first.",
    };
  }

  await loanService.collectLoanPayments(
    organizationId,
    String(payslip.employee),
    payslip.year,
    payslip.month,
    split.payments
  );

  await repository.markPayslipPaid(organizationId, payslipId);
  const saved = await repository.findPayslipDetails(organizationId, payslipId);

  return { status: "success", message: "Payslip marked as paid", data: saved };
}

// DELETE /api/payroll/:id
// Only a draft can be deleted. Its half days go back to the annual leave.
export async function deletePayslip(organizationId: string, payslipId: string): Promise<ServiceResult> {
  const payslip = await repository.findPayslipById(organizationId, payslipId);

  if (!payslip) {
    return { status: "not_found", message: "Payslip not found" };
  }

  if (payslip.status === "paid") {
    return { status: "invalid", message: "A paid payslip cannot be deleted" };
  }

  await giveBackLeaveDays(payslip);
  await repository.removePayslip(String(payslip._id));

  return { status: "success", message: "Payslip deleted" };
}
