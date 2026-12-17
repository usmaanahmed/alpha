import { z } from "zod";

// Rules for the login form data.
export const loginSchema = z.object({
  email: z.email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Rules for the "change my password" form in Settings.
export const changeMyPasswordSchema = z.object({
  currentPassword: z.string().min(1, "Please enter your current password"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});
