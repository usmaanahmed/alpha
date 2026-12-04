import mongoose from "mongoose";
import type { MedicalClaimDocument } from "./medical.types.js";

const medicalClaimSchema = new mongoose.Schema(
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
    // The medical amount in PKR.
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    // The day of the treatment.
    claimDate: {
      type: Date,
      required: true,
    },
    // The year of claimDate, saved so the yearly total is a simple search.
    year: {
      type: Number,
      required: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// The yearly total of one employee is read with this index.
medicalClaimSchema.index({ organization: 1, employee: 1, year: 1 });

export const MedicalClaim = mongoose.model<MedicalClaimDocument>(
  "MedicalClaim",
  medicalClaimSchema
);
