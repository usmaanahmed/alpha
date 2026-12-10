import { z } from "zod";

// Rules for the small "add task type" form that sits beside the type
// dropdown of the task form.
export const taskTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please write a name for the task type")
    .max(40, "The name is too long"),
  // The icon is a short word like "bug". The browser knows the pictures, so
  // here we only check that it is a plain word.
  icon: z.string().regex(/^[a-z0-9-]{1,30}$/, "Please choose a valid icon"),
  // A colour written as a hex code like #6366f1.
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Please choose a valid colour"),
});
