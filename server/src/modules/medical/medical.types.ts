import type mongoose from "mongoose";
import type { AttachmentData } from "../../types/attachment.schema.js";

export type RequestStatus = "pending" | "approved" | "rejected";

// One employee row of the "Apply Medical" page.
//
// grossSalary is null when the employee has no salary structure yet. Such an
// employee has no limit, so no claim can be applied for.
export interface MedicalEmployeeRow {
  _id: string;
  name: string;
  email: string;
  designation: string;
  photo: string;
  roleName: string;
  grossSalary: number | null;
  // The most the employee can claim in one year (gross salary x 1.5).
  yearlyLimit: number;
  // What was already claimed this year.
  usedAmount: number;
  // yearlyLimit - usedAmount, never below 0.
  remainingAmount: number;
}

// What GET /api/medical/employees sends back.
export interface MedicalEmployeesResult {
  // The year the used and remaining amounts are counted for.
  year: number;
  employees: MedicalEmployeeRow[];
}

// What the "Apply Medical" window sends.
export interface MedicalInput {
  employeeId: string;
  amount: number;
  // The day of the treatment ("2026-12-04"). Today when it is missing.
  claimDate?: string;
  // A short reason, for example "Dental treatment".
  note?: string;
}

// One saved medical claim.
export interface MedicalClaimDocument extends mongoose.Document {
  organization: mongoose.Types.ObjectId;
  employee: mongoose.Types.ObjectId;
  amount: number;
  claimDate: Date;
  year: number;
  note: string;
  documents: AttachmentData[];
  status: RequestStatus;
  requestedBy: "admin" | "employee";
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MedicalResult {
  status: "success" | "invalid" | "not_found";
  message: string;
  data?: MedicalClaimDocument;
  // Filled when a claim was answered, so the controller can tell the employee.
  employeeId?: string;
  employeeName?: string;
}

// One claim on the "Medical Claims" page.
export interface MedicalClaimRow {
  _id: string;
  employee: {
    _id: string;
    name: string;
    designation: string;
    photo: string;
  } | null;
  amount: number;
  claimDate: Date;
  year: number;
  note: string;
  documents: AttachmentData[];
  status: RequestStatus;
  requestedBy: "admin" | "employee";
  decisionNote: string;
  decidedAt: Date | null;
  decidedByName: string;
  createdAt: Date;
}

// What GET /api/medical/mine sends back: the limit of the employee who is
// logged in and every claim they sent.
export interface MyMedicalResult {
  year: number;
  grossSalary: number | null;
  yearlyLimit: number;
  // Rejected claims do not count, pending and approved ones do.
  usedAmount: number;
  remainingAmount: number;
  claims: MedicalClaimRow[];
}

// The part of a file multer saved that we keep in the database.
export interface UploadedMedicalFile {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}
