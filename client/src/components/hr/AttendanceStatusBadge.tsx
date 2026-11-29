import { ATTENDANCE_STATUS_LOOK } from "@/lib/attendanceStatus";
import { cn } from "@/lib/utils";
import type { AttendanceStatus } from "@/types/hr.types";

// A small coloured pill with an icon, for example a green "Present".
//
// It does not use the Badge component of the ui folder, because that one
// only knows the grey colours of the theme, and here every status needs
// its own colour to be seen at one glance.
export function AttendanceStatusBadge(props: {
  status: AttendanceStatus;
  // A present day with a check in after 09:30 is shown as "Late".
  isLate?: boolean;
  className?: string;
}) {
  const look = ATTENDANCE_STATUS_LOOK[props.status];
  const Icon = look.icon;

  // Late is still a present day, so it keeps the status but gets the amber
  // colours and its own word.
  const showLate = props.status === "present" && props.isLate;
  const colors = showLate ? ATTENDANCE_STATUS_LOOK.half_day.soft : look.soft;
  const label = showLate ? "Late" : look.label;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        colors,
        props.className
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
