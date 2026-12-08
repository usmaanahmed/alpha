import { z } from "zod";

// Rules for the "Apply Medical" window. The yearly limit is checked in the
// service, because it depends on the salary of the employee.
export const medicalSchema = z.object({
  employeeId: z.string().min(1, "Please choose an employee"),
  amount: z.coerce.number().gt(0, "The medical amount must be greater than 0"),
  // An empty text means "today"; the service checks the day itself.
  claimDate: z.string().optional(),
  note: z.string().max(200, "The note can have at most 200 characters").optional(),
});

// Approving may carry a note, rejecting must carry one (the service checks it).
export const decisionSchema = z.object({
  decisionNote: z.string().max(300, "The note can have at most 300 characters").optional(),
});

// The employee applies for themselves, so the form carries no employee: the
// server uses the one who is logged in.
export const myMedicalSchema = medicalSchema.omit({ employeeId: true });
