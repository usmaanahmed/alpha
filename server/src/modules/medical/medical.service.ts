// The business rules of the medical facility.
import mongoose from "mongoose";
import * as medicalRepository from "./medical.repository.js";
import { toDayStart, isFutureDay, todayStart, yearOf } from "../../utils/date.util.js";
import type {
  MedicalClaimRow,
  MedicalEmployeeRow,
  MedicalEmployeesResult,
  MedicalInput,
  MedicalResult,
} from "./medical.types.js";

// In one year an employee can claim up to 1.5 x their monthly gross salary.
export const MEDICAL_LIMIT_MULTIPLIER = 1.5;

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
  input: MedicalInput
): Promise<MedicalResult> {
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
    (input.note || "").trim()
  );

  return { status: "success", message: "Medical facility applied successfully", data: claim };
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

    rows.push({
      _id: String(claim._id),
      employee: employee,
      amount: claim.amount,
      claimDate: claim.claimDate,
      year: claim.year,
      note: claim.note || "",
    });
  }

  return rows;
}
