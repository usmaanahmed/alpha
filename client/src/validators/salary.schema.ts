import { z } from "zod";
import { deductionsSchema } from "@/validators/payroll.schema";

// The rules for the "create / edit salary" form. They match the rules on the
// server, so the same message is shown whether the check runs in the browser
// or on the server.
//
// Only the gross salary and the deductions are typed. The basic salary,
// house rent, utilities and the net salary are counted from the gross.
export const salarySchema = z.object({
  employeeId: z.string().min(1, "Please choose an employee"),
  grossSalary: z
    .number({ error: "Please write the gross salary" })
    .min(0, "The gross salary cannot be negative")
    .max(1000000000, "The gross salary looks too big"),
  deductions: deductionsSchema,
});

export type SalaryFormValues = z.infer<typeof salarySchema>;
