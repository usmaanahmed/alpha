import { z } from "zod";
import { deductionsSchema } from "../../validators/deduction.js";
import { checkbox } from "../../validators/checkbox.js";

// The payroll settings form of the organization admin.
export const payrollSettingsSchema = z.object({
  medicalPercent: z.coerce
    .number()
    .min(0, "The medical allowance cannot be negative")
    .max(100, "The medical allowance cannot be more than 100% of the basic salary"),
  // The eid bonus is a share of the gross salary (50% by default).
  eidBonusPercent: z.coerce
    .number()
    .min(0, "The eid bonus cannot be negative")
    .max(300, "The eid bonus cannot be more than 300% of the gross salary"),
  lateDaysPerDayOff: z.coerce
    .number()
    .int("Please write a whole number of days")
    .min(1, "At least 1 late day is needed for one day off")
    .max(31, "A month has at most 31 days"),
  // The id of a leave type, or an empty text for "find it by the name".
  annualLeaveType: z.string().optional().default(""),
});

// The "Generate payroll" form.
export const generatePayrollSchema = z.object({
  year: z.coerce
    .number()
    .int()
    .min(2000, "Please choose a valid year")
    .max(2100, "Please choose a valid year"),
  month: z.coerce
    .number()
    .int()
    .min(1, "Please choose a month")
    .max(12, "Please choose a month"),
  includeEidBonus: checkbox,
});

// The "Edit payslip" form of a draft payslip.
export const payslipUpdateSchema = z.object({
  deductions: deductionsSchema,
  includeEidBonus: checkbox,
  // The PKR taken for the absent days. The admin can change it.
  absentDeduction: z.coerce
    .number()
    .min(0, "The absent deduction cannot be negative")
    .max(1000000000, "The absent deduction looks too big"),
  // Every fine needs a reason.
  fines: z
    .array(
      z.object({
        reason: z.string().trim().min(1, "Please write the reason of the fine").max(200, "The reason is too long"),
        amount: z.coerce
          .number()
          .min(0, "A fine cannot be negative")
          .max(1000000000, "The fine looks too big"),
      })
    )
    .max(20, "At most 20 fines"),
});
