import { z } from "zod";

// The rules of the payroll forms. They match the rules on the server.
//
// The numbers come from inputs registered with valueAsNumber, so an empty box
// arrives here as NaN, and that is why each one has a "please write" message.

// One deduction line: a percentage of the gross salary or an exact PKR amount.
export const deductionSchema = z
  .object({
    mode: z.enum(["percent", "amount"]),
    value: z
      .number({ error: "Please write the deduction (0 for none)" })
      .min(0, "A deduction cannot be negative")
      .max(1000000000, "The deduction looks too big"),
  })
  .superRefine((deduction, ctx) => {
    if (deduction.mode === "percent" && deduction.value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "A percentage cannot be more than 100%",
      });
    }
  });

export const deductionsSchema = z.object({
  loan: deductionSchema,
  meal: deductionSchema,
  leave: deductionSchema,
  tax: deductionSchema,
});

// One percentage box of the settings form.
function percentField(name: string, max: number) {
  return z
    .number({ error: "Please write the " + name + " percentage" })
    .min(0, "A percentage cannot be negative")
    .max(max, "The " + name + " cannot be more than " + max + "%");
}

export const payrollSettingsSchema = z.object({
  medicalPercent: percentField("medical", 100),
  eidBonusPercent: percentField("eid bonus", 300),
  lateDaysPerDayOff: z
    .number({ error: "Please write the number of late days" })
    .int("Please write a whole number")
    .min(1, "At least 1")
    .max(31, "A month has at most 31 days"),
  // "" means: find the leave type with "annual" in its name.
  annualLeaveType: z.string(),
});

export type PayrollSettingsFormValues = z.infer<typeof payrollSettingsSchema>;

// The "Edit payslip" form of a draft payslip.
export const payslipEditSchema = z.object({
  deductions: deductionsSchema,
  includeEidBonus: z.boolean(),
  absentDeduction: z
    .number({ error: "Please write the absent deduction (0 for none)" })
    .min(0, "The absent deduction cannot be negative")
    .max(1000000000, "The absent deduction looks too big"),
  fines: z
    .array(
      z.object({
        reason: z.string().trim().min(1, "Please write the reason of the fine").max(200, "The reason is too long"),
        amount: z
          .number({ error: "Please write the fine amount" })
          .min(0, "A fine cannot be negative")
          .max(1000000000, "The fine looks too big"),
      })
    )
    .max(20, "At most 20 fines"),
});

export type PayslipEditFormValues = z.infer<typeof payslipEditSchema>;
