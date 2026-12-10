import mongoose from "mongoose";
import type { LoanRequestDocument } from "./loanRequest.types.js";

const loanRequestSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    loanType: {
      type: String,
      enum: ["normal", "car"],
      default: "normal",
    },
    amount: { type: Number, required: true, min: 0 },
    // Why the employee needs the loan.
    reason: { type: String, default: "", trim: true },
    months: { type: Number, required: true, min: 1 },

    // The car that is bought. A normal loan leaves these empty.
    carName: { type: String, default: "", trim: true },
    carCompany: { type: String, default: "", trim: true },
    // "new" (brand new) or "used"; empty for a normal loan.
    carCondition: { type: String, enum: ["", "new", "used"], default: "" },
    carModelYear: { type: Number, default: 0 },
    carCc: { type: Number, default: 0 },

    // The car loan split. A normal loan leaves them at 0.
    downPayment: { type: Number, default: 0 },
    employeeDownPayment: { type: Number, default: 0 },
    companyDownPayment: { type: Number, default: 0 },
    financedAmount: { type: Number, default: 0 },
    employeeFinancedAmount: { type: Number, default: 0 },
    companyFinancedAmount: { type: Number, default: 0 },
    companyMonthly: { type: Number, default: 0 },

    // The down payment percent the approver types. It stays 0 until the
    // request is approved, because the split is only counted at that moment.
    downPaymentPercent: { type: Number, default: 0 },
    // "none" (not a car loan, or not approved yet), then "pending" after the
    // approval, then "paid" once the organization marks it paid.
    downPaymentStatus: { type: String, enum: ["none", "pending", "paid"], default: "none" },
    downPaymentPaidAt: { type: Date, default: null },
    downPaymentPaidByName: { type: String, default: "" },

    employeeMonthly: { type: Number, required: true, min: 0 },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    decisionNote: { type: String, default: "", trim: true },
    decidedAt: { type: Date, default: null },
    decidedByName: { type: String, default: "" },
    loan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Loan",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

loanRequestSchema.index({ organization: 1, createdAt: -1 });
loanRequestSchema.index({ organization: 1, employee: 1, createdAt: -1 });

export const LoanRequest = mongoose.model<LoanRequestDocument>(
  "LoanRequest",
  loanRequestSchema
);
