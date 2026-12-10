import {
  Users,
  Briefcase,
  Handshake,
  Phone,
  Video,
  Presentation,
  GraduationCap,
  UserCheck,
  Target,
  Lightbulb,
  ClipboardCheck,
  CalendarCheck,
  MessageSquare,
  Coffee,
  Megaphone,
  TrendingUp,
  ShieldCheck,
  Wrench,
  Banknote,
  Rocket,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// The icons an organization can give to a meeting type. The word on the left
// is what the server stores (it keeps the same list), the picture is what we
// draw.
export const MEETING_TYPE_ICONS: {
  key: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { key: "users", label: "Team", icon: Users },
  { key: "briefcase", label: "Business", icon: Briefcase },
  { key: "handshake", label: "Client", icon: Handshake },
  { key: "phone", label: "Call", icon: Phone },
  { key: "video", label: "Video", icon: Video },
  { key: "presentation", label: "Presentation", icon: Presentation },
  { key: "graduation", label: "Training", icon: GraduationCap },
  { key: "interview", label: "Interview", icon: UserCheck },
  { key: "target", label: "Planning", icon: Target },
  { key: "lightbulb", label: "Brainstorm", icon: Lightbulb },
  { key: "review", label: "Review", icon: ClipboardCheck },
  { key: "calendar", label: "Regular", icon: CalendarCheck },
  { key: "chat", label: "Discussion", icon: MessageSquare },
  { key: "coffee", label: "Casual", icon: Coffee },
  { key: "megaphone", label: "Announcement", icon: Megaphone },
  { key: "chart", label: "Sales", icon: TrendingUp },
  { key: "shield", label: "Compliance", icon: ShieldCheck },
  { key: "wrench", label: "Technical", icon: Wrench },
  { key: "money", label: "Finance", icon: Banknote },
  { key: "rocket", label: "Launch", icon: Rocket },
];

// The colours offered in the "add meeting type" form.
export const MEETING_TYPE_SWATCHES: string[] = [
  "#6366f1",
  "#0284c7",
  "#0d9488",
  "#059669",
  "#d97706",
  "#dc2626",
  "#db2777",
  "#7c3aed",
];

// The same icons as a lookup: the word the server stores -> the picture.
export const ICON_BY_KEY: Record<string, LucideIcon> = {};
MEETING_TYPE_ICONS.forEach((item) => {
  ICON_BY_KEY[item.key] = item.icon;
});
