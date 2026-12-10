import { z } from "zod";

// What an employee sends when asking for a task.
export const taskRequestSchema = z.object({
  title: z.string().trim().min(3, "Task title must be at least 3 characters"),
  description: z.string().max(1000, "The description can have at most 1000 characters").optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  dueDate: z.string().optional(),
});

// Approving may carry a note, rejecting must carry one (the service checks it).
export const taskRequestDecisionSchema = z.object({
  decisionNote: z.string().max(300, "The note can have at most 300 characters").optional(),
});
