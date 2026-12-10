import mongoose from "mongoose";

// A car company (Toyota, Honda...) that managers pick in the car loan form.
// Each organization keeps its own list, and it grows when a manager adds a
// company that is not there yet.
const carCompanySchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    // The name in small letters. It is only used to stop "toyota" and
    // "Toyota" from being saved as two companies.
    nameKey: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

carCompanySchema.index({ organization: 1, nameKey: 1 }, { unique: true });

export const CarCompany = mongoose.model("CarCompany", carCompanySchema);
