import mongoose from "mongoose";
import { attachmentSchema } from "../../types/attachment.schema.js";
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
    // The bills and reports of the treatment. Same shape as a task file.
    documents: {
      type: [attachmentSchema],
      default: [],
    },
    // An employee asks and waits ("pending"). The admin applying for an
    // employee is already "approved". A claim saved before this flow existed
    // has no status at all, and is read as approved.
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    requestedBy: {
      type: String,
      enum: ["admin", "employee"],
      default: "admin",
    },
    // The note of the person who answered. Always written for a rejection.
    decisionNote: {
      type: String,
      default: "",
      trim: true,
    },
    decidedAt: {
      type: Date,
      default: null,
    },
    decidedByName: {
      type: String,
      default: "",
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
