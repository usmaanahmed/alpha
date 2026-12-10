import {
  Bell,
  ListChecks,
  CalendarDays,
  UserPlus,
  Building2,
  Users,
  ShieldCheck,
  Banknote,
  PartyPopper,
  Tags,
  Plane,
  Wallet,
  Clock,
  Receipt,
  HandCoins,
  Stethoscope,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// The look of every module in the bell, the notifications page and the toast.
//
// One table, so a task is always green and a meeting is always violet, in
// every place a notification is drawn. The key is the module name the server
// writes on the notification.
//
// The class names are written out in full (and not built from a colour name)
// on purpose: Tailwind only creates the classes it can find as whole words
// in the source, so "bg-" + color would silently draw nothing.
export interface NotificationTheme {
  // The name of the module as a person reads it: "Task", "Meeting"...
  label: string;
  icon: LucideIcon;
  // The rounded square behind the icon.
  chip: string;
  // The colour of the small module name written in the row.
  text: string;
  // The thin stripe on the left edge of an unread row and of the toast.
  bar: string;
  // The very light background of an unread row.
  tint: string;
  // The small dot in front of the module name on the filter buttons.
  dot: string;
}

const NOTIFICATION_THEMES: Record<string, NotificationTheme> = {
  tasks: {
    label: "Tasks",
    icon: ListChecks,
    chip: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    text: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
    tint: "bg-emerald-500/[0.07]",
    dot: "bg-emerald-500",
  },
  meetings: {
    label: "Meetings",
    icon: CalendarDays,
    chip: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
    text: "text-violet-600 dark:text-violet-400",
    bar: "bg-violet-500",
    tint: "bg-violet-500/[0.07]",
    dot: "bg-violet-500",
  },
  leaves: {
    label: "Leaves",
    icon: Plane,
    chip: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    text: "text-sky-600 dark:text-sky-400",
    bar: "bg-sky-500",
    tint: "bg-sky-500/[0.07]",
    dot: "bg-sky-500",
  },
  "leave-types": {
    label: "Leave types",
    icon: Tags,
    chip: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
    text: "text-sky-600 dark:text-sky-400",
    bar: "bg-sky-500",
    tint: "bg-sky-500/[0.07]",
    dot: "bg-sky-500",
  },
  loans: {
    label: "Loans",
    icon: HandCoins,
    chip: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    text: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
    tint: "bg-amber-500/[0.07]",
    dot: "bg-amber-500",
  },
  medical: {
    label: "Medical",
    icon: Stethoscope,
    chip: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    text: "text-rose-600 dark:text-rose-400",
    bar: "bg-rose-500",
    tint: "bg-rose-500/[0.07]",
    dot: "bg-rose-500",
  },
  payroll: {
    label: "Payroll",
    icon: Receipt,
    chip: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
    text: "text-teal-600 dark:text-teal-400",
    bar: "bg-teal-500",
    tint: "bg-teal-500/[0.07]",
    dot: "bg-teal-500",
  },
  salaries: {
    label: "Salaries",
    icon: Wallet,
    chip: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400",
    text: "text-cyan-600 dark:text-cyan-400",
    bar: "bg-cyan-500",
    tint: "bg-cyan-500/[0.07]",
    dot: "bg-cyan-500",
  },
  attendance: {
    label: "Attendance",
    icon: Clock,
    chip: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    text: "text-orange-600 dark:text-orange-400",
    bar: "bg-orange-500",
    tint: "bg-orange-500/[0.07]",
    dot: "bg-orange-500",
  },
  cheques: {
    label: "Cheques",
    icon: Banknote,
    chip: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
    text: "text-indigo-600 dark:text-indigo-400",
    bar: "bg-indigo-500",
    tint: "bg-indigo-500/[0.07]",
    dot: "bg-indigo-500",
  },
  employees: {
    label: "Employees",
    icon: UserPlus,
    chip: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    text: "text-blue-600 dark:text-blue-400",
    bar: "bg-blue-500",
    tint: "bg-blue-500/[0.07]",
    dot: "bg-blue-500",
  },
  departments: {
    label: "Departments",
    icon: Building2,
    chip: "bg-slate-500/15 text-slate-600 dark:text-slate-400",
    text: "text-slate-600 dark:text-slate-400",
    bar: "bg-slate-500",
    tint: "bg-slate-500/[0.07]",
    dot: "bg-slate-500",
  },
  teams: {
    label: "Teams",
    icon: Users,
    chip: "bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400",
    text: "text-fuchsia-600 dark:text-fuchsia-400",
    bar: "bg-fuchsia-500",
    tint: "bg-fuchsia-500/[0.07]",
    dot: "bg-fuchsia-500",
  },
  roles: {
    label: "Roles",
    icon: ShieldCheck,
    chip: "bg-stone-500/15 text-stone-600 dark:text-stone-400",
    text: "text-stone-600 dark:text-stone-400",
    bar: "bg-stone-500",
    tint: "bg-stone-500/[0.07]",
    dot: "bg-stone-500",
  },
  holidays: {
    label: "Holidays",
    icon: PartyPopper,
    chip: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
    text: "text-pink-600 dark:text-pink-400",
    bar: "bg-pink-500",
    tint: "bg-pink-500/[0.07]",
    dot: "bg-pink-500",
  },
};

// A module that is not in the table (a new one, or an old line) still gets a
// calm grey look instead of breaking the row.
const DEFAULT_THEME: NotificationTheme = {
  label: "General",
  icon: Bell,
  chip: "bg-muted text-muted-foreground",
  text: "text-muted-foreground",
  bar: "bg-muted-foreground/50",
  tint: "bg-muted/50",
  dot: "bg-muted-foreground/50",
};

export function getNotificationTheme(module: string): NotificationTheme {
  return NOTIFICATION_THEMES[module] || DEFAULT_THEME;
}
