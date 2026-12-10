import { cn } from "@/lib/utils";
import { getNotificationTheme } from "@/lib/notificationTheme";

// The coloured square with the picture of the module it came from.
//
// The colour and the icon come from lib/notificationTheme.ts, so the bell
// menu, the notifications page and the toast always agree: a task is green,
// a meeting is violet, and a full bell can be read without reading.
export function NotificationIcon(props: { module: string; className?: string }) {
  const theme = getNotificationTheme(props.module);
  const Icon = theme.icon;

  return (
    <span
      className={cn(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
        theme.chip,
        props.className
      )}
    >
      <Icon className="h-4.5 w-4.5" />
    </span>
  );
}
