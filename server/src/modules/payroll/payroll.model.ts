import mongoose from "mongoose";
import type { PayslipDocument } from "./payroll.types.js";

export type { PayslipDocument } from "./payroll.types.js";

// One deduction line of a payslip: how the organization set it (a percentage
// or an exact PKR amount), and how many PKR it really took this month.
const payslipDeductionSchema = new mongoose.Schema(
  {
    mode: { type: String, enum: ["percent", "amount"], default: "amount" },
    value: { type: Number, default: 0, min: 0 },
    amount: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

// The payslip of ONE employee for ONE month.
//
// It keeps a copy of every number (the percentages too), so a payslip of
// March still says the same thing after the salary or the settings change
// in June.
const payslipSchema = new mongoose.Schema(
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
    year: { type: Number, required: true },
    // 1 is January, 12 is December.
    month: { type: Number, required: true, min: 1, max: 12 },

    // A draft can still be changed or made again. A paid payslip is final.
    status: { type: String, enum: ["draft", "paid"], default: "draft" },
    paidAt: { type: Date, default: null },

    // --- What the employee earns ---
    basicSalary: { type: Number, required: true, min: 0 },
    houseRentPercent: { type: Number, default: 0 },
    houseRent: { type: Number, default: 0 },
    utilitiesPercent: { type: Number, default: 0 },
    utilities: { type: Number, default: 0 },
    grossSalary: { type: Number, default: 0 },
    medicalPercent: { type: Number, default: 0 },
    medical: { type: Number, default: 0 },
    eidBonusPercent: { type: Number, default: 0 },
    includeEidBonus: { type: Boolean, default: false },
    eidBonus: { type: Number, default: 0 },
    // The approved medical claims of this month, paid back with the salary.
    medicalClaim: { type: Number, default: 0 },

    // --- The deductions set by the organization ---
    deductions: {
      loan: { type: payslipDeductionSchema, default: () => ({}) },
      meal: { type: payslipDeductionSchema, default: () => ({}) },
      leave: { type: payslipDeductionSchema, default: () => ({}) },
      tax: { type: payslipDeductionSchema, default: () => ({}) },
    },

    // The loan installment the loans asked for this month. The loan
    // deduction above can be lower when the employee pays less.
    loanDue: { type: Number, default: 0 },

    // --- What the attendance of the month said ---
    daysInMonth: { type: Number, default: 30 },
    // gross salary / days of the month: the price of one day off.
    perDaySalary: { type: Number, default: 0 },

    // Late arrivals (check in after 09:30).
    lateDays: { type: Number, default: 0 },
    lateDaysPerDayOff: { type: Number, default: 3 },
    lateDayOffs: { type: Number, default: 0 },
    lateDeduction: { type: Number, default: 0 },

    // Half days are taken from the annual leave first. Only what the leave
    // balance could not cover is taken from the salary.
    halfDays: { type: Number, default: 0 },
    leaveBalance: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LeaveBalance",
      default: null,
    },
    leaveTypeName: { type: String, default: "" },
    leaveDaysTaken: { type: Number, default: 0 },
    unpaidHalfDayDays: { type: Number, default: 0 },
    halfDayDeduction: { type: Number, default: 0 },

    // Days the HR / admin marked as absent. Each one costs one day of salary.
    absentDays: { type: Number, default: 0 },
    // The PKR taken for the absent days. It starts as absentDays x one day,
    // and the admin can type another amount on a draft payslip.
    absentDeduction: { type: Number, default: 0, min: 0 },

    // Fines of this month. Every fine has a reason, so the employee can see
    // why the money was taken.
    fines: {
      type: [
        new mongoose.Schema(
          {
            reason: { type: String, required: true, trim: true },
            amount: { type: Number, required: true, min: 0 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    fineTotal: { type: Number, default: 0 },

    // --- The result ---
    totalDeductions: { type: Number, default: 0 },
    netSalary: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// One payslip per employee per month. The database refuses a second one.
payslipSchema.index({ organization: 1, employee: 1, year: 1, month: 1 }, { unique: true });

// The payroll page reads one month of one organization.
payslipSchema.index({ organization: 1, year: 1, month: 1 });

export const Payslip = mongoose.model<PayslipDocument>("Payslip", payslipSchema);
