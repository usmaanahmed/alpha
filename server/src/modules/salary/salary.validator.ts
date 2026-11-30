import { z } from "zod";
import { deductionsSchema } from "../../validators/deduction.js";

// Rules for the "create salary" and "edit salary" forms.
//
// The amounts come from number inputs, so coerce turns the text "45000" into
// the number 45000 before the rules below look at it.
//
// Only the gross salary and the deductions are sent. The server splits the
// gross into basic, house rent and utilities, and counts the net salary.
export const salarySchema = z.object({
  employeeId: z.string().min(1, "Please choose an employee"),
  grossSalary: z.coerce
    .number()
    .min(0, "The gross salary cannot be negative")
    .max(1000000000, "The gross salary looks too big"),
  deductions: deductionsSchema,
});
