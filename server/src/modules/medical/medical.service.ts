// The business rules of the medical facility.
import mongoose from "mongoose";
import * as medicalRepository from "./medical.repository.js";
import { toDayStart, isFutureDay, todayStart, yearOf } from "../../utils/date.util.js";
import { MEDICAL_LIMIT_MULTIPLIER } from "../../utils/payrollMath.util.js";
import type {
  MedicalClaimRow,
  MedicalEmployeeRow,
  MedicalEmployeesResult,
  MedicalInput,
  MedicalResult,
  MyMedicalResult,
  UploadedMedicalFile,
} from "./medical.types.js";


// Round a PKR amount to two decimals.
function roundMoney(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function yearlyLimitOf(grossSalary: number): number {
  return roundMoney(grossSalary * MEDICAL_LIMIT_MULTIPLIER);
}

// GET /api/medical/employees
// Every active employee with the medical amount left for this year.
export async function getMedicalEmployees(organizationId: string): Promise<MedicalEmployeesResult> {
  const year = yearOf(todayStart());

  const employees = await medicalRepository.findActiveEmployees(organizationId);
  const salaries = await medicalRepository.findGrossSalaries(organizationId);
  const claims = await medicalRepository.findClaimsOfYear(organizationId, year);

  // Lookups by employee id, so we do not search the whole list again for
  // every employee.
  const grossByEmployee: Record<string, number> = {};

  for (const salary of salaries) {
    grossByEmployee[String(salary.employee)] = salary.grossSalary;
  }

  const usedByEmployee: Record<string, number> = {};

  for (const claim of claims) {
    const employeeId = String(claim.employee);
    const usedBefore = usedByEmployee[employeeId] || 0;

    usedByEmployee[employeeId] = usedBefore + claim.amount;
  }

  const rows: MedicalEmployeeRow[] = [];

  for (const employee of employees) {
    const employeeId = String(employee._id);
    let grossSalary: number | null = null;
    let yearlyLimit = 0;

    if (grossByEmployee[employeeId] !== undefined) {
      grossSalary = grossByEmployee[employeeId];
      yearlyLimit = yearlyLimitOf(grossSalary);
    }

    const usedAmount = roundMoney(usedByEmployee[employeeId] || 0);
    const remainingAmount = Math.max(0, roundMoney(yearlyLimit - usedAmount));

    rows.push({
      _id: employeeId,
      name: employee.name,
      email: employee.email,
      designation: employee.designation || "",
      photo: employee.photo || "",
      roleName: employee.role ? employee.role.name : "",
      grossSalary: grossSalary,
      yearlyLimit: yearlyLimit,
      usedAmount: usedAmount,
      remainingAmount: remainingAmount,
    });
  }

  return { year: year, employees: rows };
}

// POST /api/medical
// Save the medical claim the admin applied for.
export async function createClaim(
  organizationId: string,
  input: MedicalInput,
  files: UploadedMedicalFile[],
  // The admin applies for an employee (approved at once), or an employee
  // applies for themselves (pending until somebody answers).
  requestedBy: "admin" | "employee"
): Promise<MedicalResult> {
  // A claim needs proof (a bill or report) and a note.
  if (files.length === 0) {
    return { status: "invalid", message: "Please attach at least one document" };
  }

  if ((input.note || "").trim() === "") {
    return { status: "invalid", message: "Please write a note" };
  }

  // The employee must be an active employee of MY organization.
  if (!mongoose.isValidObjectId(input.employeeId)) {
    return { status: "invalid", message: "Please choose an employee" };
  }

  const employee = await medicalRepository.findActiveEmployeeById(organizationId, input.employeeId);

  if (!employee) {
    return { status: "invalid", message: "Please choose an employee of your organization" };
  }

  // The limit comes from the gross salary, so a salary must exist.
  const salary = await medicalRepository.findGrossSalaryOfEmployee(
    organizationId,
    String(employee._id)
  );

  if (!salary) {
    return {
      status: "invalid",
      message: "This employee has no salary yet, so the medical limit cannot be counted",
    };
  }

  // The day of the treatment: today unless another day was given.
  let claimDate = todayStart();

  if (input.claimDate) {
    const givenDay = toDayStart(input.claimDate);

    if (!givenDay) {
      return { status: "invalid", message: "Please choose a valid date" };
    }

    if (isFutureDay(givenDay)) {
      return { status: "invalid", message: "The date cannot be in the future" };
    }

    claimDate = givenDay;
  }

  // The limit is counted per year of the claim date.
  const year = yearOf(claimDate);
  const yearlyLimit = yearlyLimitOf(salary.grossSalary);

  const oldClaims = await medicalRepository.findClaimsOfEmployeeInYear(
    organizationId,
    String(employee._id),
    year
  );

  let usedAmount = 0;

  for (const oldClaim of oldClaims) {
    usedAmount = usedAmount + oldClaim.amount;
  }

  const remainingAmount = Math.max(0, roundMoney(yearlyLimit - usedAmount));
  const amount = roundMoney(input.amount);

  if (amount > remainingAmount) {
    return {
      status: "invalid",
      message:
        "Only PKR " +
        remainingAmount.toLocaleString("en-US") +
        " is left of the yearly medical limit of PKR " +
        yearlyLimit.toLocaleString("en-US") +
        " for " +
        year,
    };
  }

  const claim = await medicalRepository.insertClaim(
    organizationId,
    String(employee._id),
    amount,
    claimDate,
    year,
    (input.note || "").trim(),
    files,
    requestedBy === "employee" ? "pending" : "approved",
    requestedBy
  );

  let message = "Medical facility applied successfully";

  if (requestedBy === "employee") {
    message = "Your medical request was sent";
  }

  return {
    status: "success",
    message: message,
    data: claim,
    employeeId: String(employee._id),
    employeeName: employee.name,
  };
}

// GET /api/medical/claims
// Every claim of the organization, newest first.
export async function getClaims(organizationId: string): Promise<MedicalClaimRow[]> {
  const claims = await medicalRepository.findClaims(organizationId);
  const rows: MedicalClaimRow[] = [];

  for (const claim of claims) {
    let employee: MedicalClaimRow["employee"] = null;

    if (claim.employee) {
      employee = {
        _id: String(claim.employee._id),
        name: claim.employee.name,
        designation: claim.employee.designation || "",
        photo: claim.employee.photo || "",
      };
    }

    rows.push(toClaimRow(claim, employee));
  }

  return rows;
}

// One saved claim as the screens read it. A claim saved before the approval
// flow existed has no status, and it counts as approved.
function toClaimRow(claim: any, employee: MedicalClaimRow["employee"]): MedicalClaimRow {
  return {
    _id: String(claim._id),
    employee: employee,
    amount: claim.amount,
    claimDate: claim.claimDate,
    year: claim.year,
    note: claim.note || "",
    documents: claim.documents || [],
    status: claim.status || "approved",
    requestedBy: claim.requestedBy || "admin",
    decisionNote: claim.decisionNote || "",
    decidedAt: claim.decidedAt || null,
    decidedByName: claim.decidedByName || "",
    createdAt: claim.createdAt,
  };
}

// GET /api/medical/mine
// The limit and the claims of the employee who is logged in.
export async function getMyMedical(
  organizationId: string,
  employeeId: string
): Promise<MyMedicalResult> {
  const year = yearOf(todayStart());

  const salary = await medicalRepository.findGrossSalaryOfEmployee(organizationId, employeeId);
  const claimsOfYear = await medicalRepository.findClaimsOfEmployeeInYear(
    organizationId,
    employeeId,
    year
  );
  const allClaims = await medicalRepository.findClaimsOfEmployee(organizationId, employeeId);

  let grossSalary: number | null = null;
  let yearlyLimit = 0;

  if (salary) {
    grossSalary = salary.grossSalary;
    yearlyLimit = yearlyLimitOf(grossSalary);
  }

  let usedAmount = 0;

  for (const claim of claimsOfYear) {
    usedAmount = usedAmount + claim.amount;
  }

  usedAmount = roundMoney(usedAmount);

  return {
    year: year,
    grossSalary: grossSalary,
    yearlyLimit: yearlyLimit,
    usedAmount: usedAmount,
    remainingAmount: Math.max(0, roundMoney(yearlyLimit - usedAmount)),
    claims: allClaims.map((claim) => toClaimRow(claim, null)),
  };
}

// PATCH /api/medical/:id/approve and /reject
// Approving only changes the status (the amount already counts against the
// yearly limit while the claim is pending). A rejection frees the amount again
// and always carries the reason.
export async function answerClaim(
  organizationId: string,
  claimId: string,
  decision: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string
): Promise<MedicalResult> {
  const note = decisionNote.trim();

  if (decision === "rejected" && note === "") {
    return { status: "invalid", message: "Please write the reason of the rejection" };
  }

  if (!mongoose.isValidObjectId(claimId)) {
    return { status: "not_found", message: "Medical request not found" };
  }

  const claim = await medicalRepository.findClaimById(organizationId, claimId);

  if (!claim) {
    return { status: "not_found", message: "Medical request not found" };
  }

  if ((claim.status || "approved") !== "pending") {
    return { status: "invalid", message: "This request was already answered" };
  }

  const answered = await medicalRepository.answerPendingClaim(
    organizationId,
    claimId,
    decision,
    note,
    decidedByName
  );

  if (!answered) {
    return { status: "invalid", message: "This request was already answered" };
  }

  return {
    status: "success",
    message: "The medical request was " + decision,
    employeeId: String(claim.employee),
  };
}
