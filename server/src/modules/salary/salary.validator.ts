import { z } from "zod";
import { deductionsSchema } from "../../validators/deduction.js";

// Rules for the "create salary" and "edit salary" forms.
//
// The amounts come from number inputs, so coerce turns the text "45000" into
// the number 45000 before the rules below look at it.
//
// Only the basic salary and the deductions are sent. The allowances and the
// gross and net salary are counted by the server from the payroll settings.
export const salarySchema = z.object({
  employeeId: z.string().min(1, "Please choose an employee"),
  basicSalary: z.coerce
    .number()
    .min(0, "The basic salary cannot be negative")
    .max(1000000000, "The basic salary looks too big"),
  deductions: deductionsSchema,
});
