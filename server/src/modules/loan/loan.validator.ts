import { z } from "zod";

// Rules for the "Apply Loan" window. The limit of the employee is checked
// in the service, because it depends on the role.
export const loanSchema = z.object({
  employeeId: z.string().min(1, "Please choose an employee"),
  amount: z.coerce
    .number()
    .gt(0, "The loan amount must be greater than 0"),
  loanType: z.enum(["normal", "car"]).optional(),
  // Only for a loan from before this software. An empty text means "not
  // given", and the service checks the day itself.
  loanDate: z.string().optional(),
  payments: z
    .array(
      z.object({
        year: z.coerce.number().int().min(2000, "Please choose a valid year").max(2100, "Please choose a valid year"),
        month: z.coerce.number().int().min(1, "Please choose a month").max(12, "Please choose a month"),
        amount: z.coerce.number().gt(0, "Every payment must be greater than 0"),
      })
    )
    .optional(),
});

// Rules for collecting one installment. Only the month is sent; the amount is
// decided by the server.
export const collectSchema = z.object({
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
  // The amount the employee really pays this month. The service checks it
  // against the remaining loan.
  amount: z.coerce.number().gt(0, "The amount must be greater than 0").optional(),
});
