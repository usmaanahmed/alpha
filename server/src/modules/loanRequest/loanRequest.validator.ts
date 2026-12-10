import { z } from "zod";

// What an employee sends when asking for a loan. The rules that depend on
// the role (the limit, "only a manager can ask for a car loan") are checked
// in the service.
export const loanRequestSchema = z.object({
  loanType: z.enum(["normal", "car"]),
  amount: z.coerce.number().gt(0, "The amount must be greater than 0"),
  // The employee must always say why the loan is needed.
  reason: z
    .string()
    .trim()
    .min(1, "Please write the reason for the loan")
    .max(300, "The reason can have at most 300 characters"),
  // The car fields. They are required for a car loan: the service checks that.
  carName: z.string().trim().max(60, "The car name is too long").optional(),
  carCompany: z.string().trim().max(40, "The company name is too long").optional(),
  carCondition: z.enum(["new", "used"]).optional(),
  carModelYear: z.coerce.number().int().optional(),
  carCc: z.coerce.number().int().optional(),
});

// Approving may carry a note, rejecting must carry one (the service checks it).
export const decisionSchema = z.object({
  decisionNote: z.string().max(300, "The note can have at most 300 characters").optional(),
  // Only a car loan approval sends this. The service checks it is needed.
  downPaymentPercent: z.coerce.number().optional(),
});
