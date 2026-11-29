import mongoose from "mongoose";
import type { PayrollSettingDocument } from "./payroll.types.js";

export type { PayrollSettingDocument } from "./payroll.types.js";

// The payroll rules of ONE organization. The organization admin sets them
// once, and they are used for every employee.
//
// The defaults here must stay the same as DEFAULT_PAYROLL_SETTINGS in
// utils/payrollSettings.util.ts, which is used while this row does not exist.
const payrollSettingSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      // One settings row per organization.
      unique: true,
    },
    // The allowances, each one a percentage of the basic salary.
    houseRentPercent: { type: Number, default: 45, min: 0 },
    utilitiesPercent: { type: Number, default: 10, min: 0 },
    medicalPercent: { type: Number, default: 10, min: 0 },
    eidBonusPercent: { type: Number, default: 100, min: 0 },
    // 3 late arrivals in one month = one day of salary taken away.
    lateDaysPerDayOff: { type: Number, default: 3, min: 1 },
    // The leave type a half day is taken from. null = find "annual" by name.
    annualLeaveType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveType",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export const PayrollSetting = mongoose.model<PayrollSettingDocument>(
  "PayrollSetting",
  payrollSettingSchema
);
