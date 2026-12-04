import type mongoose from "mongoose";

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
  createdAt: Date;
  updatedAt: Date;
}

export interface MedicalResult {
  status: "success" | "invalid";
  message: string;
  data?: MedicalClaimDocument;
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
}
