import { z } from "zod";
import { deductionsSchema } from "../../validators/deduction.js";
import { checkbox } from "../../validators/checkbox.js";

// The payroll settings form of the organization admin.
export const payrollSettingsSchema = z.object({
  houseRentPercent: z.coerce
    .number()
    .min(0, "The house rent cannot be negative")
    .max(100, "The house rent cannot be more than 100% of the basic salary"),
  utilitiesPercent: z.coerce
    .number()
    .min(0, "The utilities cannot be negative")
    .max(100, "The utilities cannot be more than 100% of the basic salary"),
  medicalPercent: z.coerce
    .number()
    .min(0, "The medical allowance cannot be negative")
    .max(100, "The medical allowance cannot be more than 100% of the basic salary"),
  // An eid bonus can be more than one basic salary, so it may go up to 300%.
  eidBonusPercent: z.coerce
    .number()
    .min(0, "The eid bonus cannot be negative")
    .max(300, "The eid bonus cannot be more than 300% of the basic salary"),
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
});
