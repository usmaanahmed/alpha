import { z } from "zod";

// Rules for the login form.
export const loginSchema = z.object({
  email: z.email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Rules for the "change my password" form in Settings.
export const changeMyPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Please enter your current password'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please type the new password again'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: 'The two new passwords do not match',
    path: ['confirmPassword'],
  })

export type ChangeMyPasswordFormValues = z.infer<typeof changeMyPasswordSchema>

// The type of the login form values, made from the schema above.
export type LoginFormValues = z.infer<typeof loginSchema>;
