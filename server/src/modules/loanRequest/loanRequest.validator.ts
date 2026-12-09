import { z } from "zod";

// What an employee sends when asking for a loan. The rules that depend on
// the role (the limit, "only a manager can ask for a car loan") are checked
// in the service.
export const loanRequestSchema = z.object({
  loanType: z.enum(["normal", "car"]),
  amount: z.coerce.number().gt(0, "The amount must be greater than 0"),
});

// Approving may carry a note, rejecting must carry one (the service checks it).
export const decisionSchema = z.object({
  decisionNote: z.string().max(300, "The note can have at most 300 characters").optional(),
});
