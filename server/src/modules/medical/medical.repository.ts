import { Employee } from "../employee/employee.model.js";
import { Salary } from "../salary/salary.model.js";
import { User } from "../user/user.model.js";
import { MedicalClaim } from "./medical.model.js";
import type { UploadedMedicalFile } from "./medical.types.js";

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
    .select("_id name")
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
  return MedicalClaim.find({ organization: organizationId, year: year, status: { $ne: "rejected" } })
    .select("employee amount")
    .lean();
}

// Every claim of one employee in one year.
export async function findClaimsOfEmployeeInYear(
  organizationId: string,
  employeeId: string,
  year: number
) {
  return MedicalClaim.find({
    organization: organizationId,
    employee: employeeId,
    year: year,
    // A rejected claim does not use the limit, a pending one is kept aside.
    status: { $ne: "rejected" },
  })
    .select("amount")
    .lean();
}

export async function insertClaim(
  organizationId: string,
  employeeId: string,
  amount: number,
  claimDate: Date,
  year: number,
  note: string,
  files: UploadedMedicalFile[],
  status: "pending" | "approved",
  requestedBy: "admin" | "employee"
) {
  return MedicalClaim.create({
    status: status,
    requestedBy: requestedBy,
    documents: files.map((file) => ({
      fileName: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      uploadedBy: null,
      uploadedByType: "organization",
      uploadedAt: new Date(),
    })),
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

// Every claim of ONE employee, newest first.
export async function findClaimsOfEmployee(organizationId: string, employeeId: string) {
  return MedicalClaim.find({ organization: organizationId, employee: employeeId })
    .sort({ claimDate: -1, createdAt: -1 })
    .lean();
}

export async function findClaimById(organizationId: string, claimId: string) {
  return MedicalClaim.findOne({ _id: claimId, organization: organizationId }).lean();
}

// Answer a claim, but only while it is still pending. "status: pending" in
// the search stops two people from answering the same claim at once.
export async function answerPendingClaim(
  organizationId: string,
  claimId: string,
  status: "approved" | "rejected",
  decisionNote: string,
  decidedByName: string
) {
  return MedicalClaim.findOneAndUpdate(
    { _id: claimId, organization: organizationId, status: "pending" },
    {
      status: status,
      decisionNote: decisionNote,
      decidedAt: new Date(),
      decidedByName: decidedByName,
    },
    { new: true }
  ).lean();
}

// The name of the account that answers (a person or the organization).
export async function findUserName(userId: string) {
  const user = await User.findById(userId).select("name").lean();
  return user ? user.name : "";
}
