import { z } from "zod";
import { MEETING_TYPE_ICONS } from "./meetingType.types.js";

// Rules for the small "add meeting type" form that sits beside the type
// dropdown of the meeting form.
export const meetingTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please write a name for the meeting type")
    .max(40, "The name is too long"),
  icon: z.enum(MEETING_TYPE_ICONS),
  // A colour written as a hex code like #6366f1.
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Please choose a valid colour"),
});
