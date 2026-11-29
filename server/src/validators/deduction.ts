import { z } from "zod";

// One deduction line of a form: is it a percentage or an exact PKR amount,
// and how much. The salary form and the payslip form both use it.
export const deductionSchema = z
  .object({
    mode: z.enum(["percent", "amount"]),
    value: z.coerce
      .number()
      .min(0, "A deduction cannot be negative")
      .max(1000000000, "The deduction looks too big"),
  })
  // A percentage is a share of the gross salary, so it cannot be above 100.
  .superRefine((deduction, ctx) => {
    if (deduction.mode === "percent" && deduction.value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "A percentage deduction cannot be more than 100%",
      });
    }
  });

// The four deduction lines together.
export const deductionsSchema = z.object({
  loan: deductionSchema,
  meal: deductionSchema,
  leave: deductionSchema,
  tax: deductionSchema,
});
