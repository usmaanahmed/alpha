import mongoose from "mongoose";
import type { LoanDocument } from "./loan.types.js";

const loanSchema = new mongoose.Schema(
  {
    // We take the organization id from the login token, never from the form.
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
    // The loan amount the admin entered, in PKR.
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    // The loan is paid back in this many equal monthly installments. It is
    // saved with the loan, so changing the rule later never changes old loans.
    installmentMonths: {
      type: Number,
      required: true,
    },
    monthlyInstallment: {
      type: Number,
      required: true,
    },
    // The day the loan was taken. For a new loan it is today; for a loan
    // from before this software it is the real, older day. The months to
    // collect are counted from this day, not from createdAt (the day the
    // loan was typed into the software).
    loanDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    // createdAt (the time the loan was applied for) is added automatically.
    timestamps: true,
  }
);

// The loans are read for one organization, newest first.
loanSchema.index({ organization: 1, createdAt: -1 });

export const Loan = mongoose.model<LoanDocument>("Loan", loanSchema);
