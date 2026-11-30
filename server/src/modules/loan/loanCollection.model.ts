import mongoose from "mongoose";
import type { LoanCollectionDocument } from "./loan.types.js";

// One collected installment: the money of one month of one loan.
const loanCollectionSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    loan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Loan",
      required: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    // The month this installment is for. month is 1 for January.
    year: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    // The PKR that was collected.
    amount: { type: Number, required: true, min: 0 },
  },
  {
    // createdAt is the moment the installment was collected.
    timestamps: true,
  }
);

// One month of one loan can be collected only ONCE. The service checks this
// too, but the index is the real lock.
loanCollectionSchema.index({ loan: 1, year: 1, month: 1 }, { unique: true });

loanCollectionSchema.index({ organization: 1 });

export const LoanCollection = mongoose.model<LoanCollectionDocument>(
  "LoanCollection",
  loanCollectionSchema
);
