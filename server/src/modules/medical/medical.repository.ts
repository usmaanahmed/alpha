import { Employee } from "../employee/employee.model.js";
import { Salary } from "../salary/salary.model.js";
import { MedicalClaim } from "./medical.model.js";

// The active employees of one organization, with the name of their role.
export async function findActiveEmployees(organizationId: string) {
  return Employee.find({ organization: organizationId, status: "active" })
    .populate<{ role: { name: string } | null }>("role", "name")
    .sort({ name: 1 })
    .lean();
}

// One active employee of this organization. The organization id is part of
// the search, so nobody can claim for the employee of another organization.
export async function findActiveEmployeeById(organizationId: string, employeeId: string) {
  return Employee.findOne({ _id: employeeId, organization: organizationId, status: "active" })
    .select("_id")
    .lean();
}

// The gross salary of every employee that has a salary structure.
export async function findGrossSalaries(organizationId: string) {
  return Salary.find({ organization: organizationId })
    .select("employee grossSalary")
    .lean();
}

export async function findGrossSalaryOfEmployee(organizationId: string, employeeId: string) {
  return Salary.findOne({ organization: organizationId, employee: employeeId })
    .select("grossSalary")
    .lean();
}

// Every claim of one organization in one year.
export async function findClaimsOfYear(organizationId: string, year: number) {
  return MedicalClaim.find({ organization: organizationId, year: year })
    .select("employee amount")
    .lean();
}

// Every claim of one employee in one year.
export async function findClaimsOfEmployeeInYear(
  organizationId: string,
  employeeId: string,
  year: number
) {
  return MedicalClaim.find({ organization: organizationId, employee: employeeId, year: year })
    .select("amount")
    .lean();
}

export async function insertClaim(
  organizationId: string,
  employeeId: string,
  amount: number,
  claimDate: Date,
  year: number,
  note: string
) {
  return MedicalClaim.create({
    organization: organizationId,
    employee: employeeId,
    amount: amount,
    claimDate: claimDate,
    year: year,
    note: note,
  });
}

// Every claim of one organization with its employee, newest first.
export async function findClaims(organizationId: string) {
  return MedicalClaim.find({ organization: organizationId })
    .populate<{
      employee: { _id: unknown; name: string; designation: string; photo: string } | null;
    }>("employee", "name designation photo")
    .sort({ claimDate: -1, createdAt: -1 })
    .lean();
}
