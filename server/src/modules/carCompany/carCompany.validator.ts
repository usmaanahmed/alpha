import { z } from "zod";

export const carCompanySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please write the company name")
    .max(40, "The company name is too long"),
});
