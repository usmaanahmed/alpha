// Every database query of the payroll module.
import { Payslip } from "./payroll.model.js";
import { PayrollSetting } from "./payrollSetting.model.js";
import { Salary } from "../salary/salary.model.js";
import { Attendance } from "../attendance/attendance.model.js";
import { MedicalClaim } from "../medical/medical.model.js";
import { LeaveType } from "../leaveType/leaveType.model.js";
import { LeaveBalance } from "../leave/leaveBalance.model.js";
import type { LeaveBalanceDocument } from "../leave/leaveBalance.model.js";
import type {
  PayslipEmployee,
  PayslipNumbers,
  PayrollSettingsInput,
} from "./payroll.types.js";

const EMPLOYEE_FIELDS = "name email photo designation status";

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
// Make the settings row if it is not there, otherwise change it.
export async function saveSettings(
  organizationId: string,
  input: PayrollSettingsInput,
  annualLeaveTypeId: string | null
) {
  return PayrollSetting.findOneAndUpdate(
    { organization: organizationId },
    {
      organization: organizationId,
      medicalPercent: input.medicalPercent,
      eidBonusPercent: input.eidBonusPercent,
      lateDaysPerDayOff: input.lateDaysPerDayOff,
      annualLeaveType: annualLeaveTypeId,
    },
    // upsert makes the row the first time, new gives back the saved row.
    { upsert: true, new: true }
  );
}

// ---------------------------------------------------------------------------
// Leave types and leave balances
// ---------------------------------------------------------------------------
// The leave types for the dropdown of the settings form.
export async function findLeaveTypes(organizationId: string) {
  return LeaveType.find({ organization: organizationId, status: "active" })
    .select("name daysPerYear")
    .sort({ name: 1 });
}

export async function findLeaveTypeById(organizationId: string, leaveTypeId: string) {
  return LeaveType.findOne({ _id: leaveTypeId, organization: organizationId });
}

// The first leave type whose name has the word "annual" in it.
export async function findAnnualLeaveTypeByName(organizationId: string) {
  return LeaveType.findOne({
    organization: organizationId,
    status: "active",
    name: { $regex: "annual", $options: "i" },
  });
}

export async function findLeaveBalanceById(balanceId: string) {
  return LeaveBalance.findById(balanceId);
}

export async function saveLeaveBalance(balance: LeaveBalanceDocument) {
  await balance.save();
}

// ---------------------------------------------------------------------------
// Salaries and attendance
// ---------------------------------------------------------------------------
// Every salary structure of the organization, with its employee.
export async function findSalariesWithEmployee(organizationId: string) {
  return Salary.find({ organization: organizationId })
    .populate<{ employee: PayslipEmployee | null }>("employee", EMPLOYEE_FIELDS)
    .lean();
}

// The attendance rows of the whole organization for one month. We only need
// three fields to count the late days, the half days and the absent days.
export async function findMonthAttendance(
  organizationId: string,
  firstDay: Date,
  firstDayOfNextMonth: Date
) {
  return Attendance.find({
    organization: organizationId,
    date: { $gte: firstDay, $lt: firstDayOfNextMonth },
  })
    .select("employee status isLate")
    .lean();
}

// The approved medical claims of the whole organization for one month.
// A claim saved before the approval flow has no status and counts as approved.
export async function findApprovedMedicalClaims(
  organizationId: string,
  firstDay: Date,
  firstDayOfNextMonth: Date
) {
  return MedicalClaim.find({
    organization: organizationId,
    status: { $nin: ["pending", "rejected"] },
    claimDate: { $gte: firstDay, $lt: firstDayOfNextMonth },
  })
    .select("employee amount")
    .lean();
}

// ---------------------------------------------------------------------------
// Payslips
// ---------------------------------------------------------------------------
export async function findPayslipOfMonth(
  organizationId: string,
  employeeId: string,
  year: number,
  month: number
) {
  return Payslip.findOne({
    organization: organizationId,
    employee: employeeId,
    year: year,
    month: month,
  });
}

export async function findPayslipById(organizationId: string, payslipId: string) {
  return Payslip.findOne({ _id: payslipId, organization: organizationId });
}

// One payslip with its employee, for the detail window.
export async function findPayslipDetails(organizationId: string, payslipId: string) {
  return Payslip.findOne({ _id: payslipId, organization: organizationId })
    .populate<{ employee: PayslipEmployee | null }>("employee", EMPLOYEE_FIELDS)
    .lean();
}

// Every payslip of one month, with the employee filled in.
export async function findPayslipsOfMonth(organizationId: string, year: number, month: number) {
  return Payslip.find({ organization: organizationId, year: year, month: month })
    .populate<{ employee: PayslipEmployee | null }>("employee", EMPLOYEE_FIELDS)
    .sort({ createdAt: 1 })
    .lean();
}

// Make the payslip of this employee and month, or replace the numbers of the
// draft that is already there.
export async function upsertPayslip(
  organizationId: string,
  employeeId: string,
  year: number,
  month: number,
  numbers: PayslipNumbers,
  leaveBalanceId: string | null,
  leaveTypeName: string
) {
  return Payslip.findOneAndUpdate(
    {
      organization: organizationId,
      employee: employeeId,
      year: year,
      month: month,
    },
    {
      ...numbers,
      organization: organizationId,
      employee: employeeId,
      year: year,
      month: month,
      status: "draft",
      paidAt: null,
      leaveBalance: leaveBalanceId,
      leaveTypeName: leaveTypeName,
    },
    { upsert: true, new: true }
  );
}

// Change the numbers of one draft payslip.
export async function updatePayslipNumbers(
  organizationId: string,
  payslipId: string,
  numbers: PayslipNumbers
) {
  return Payslip.findOneAndUpdate(
    { _id: payslipId, organization: organizationId },
    numbers,
    { new: true }
  );
}

export async function markPayslipPaid(organizationId: string, payslipId: string) {
  return Payslip.findOneAndUpdate(
    { _id: payslipId, organization: organizationId },
    { status: "paid", paidAt: new Date() },
    { new: true }
  );
}

export async function removePayslip(payslipId: string) {
  await Payslip.deleteOne({ _id: payslipId });
}
