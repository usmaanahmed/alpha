import { X } from "lucide-react";
import { NotificationIcon } from "@/components/notifications/NotificationIcon";
import { NotificationBy } from "@/components/notifications/NotificationBy";
import { getNotificationTheme } from "@/lib/notificationTheme";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/notification.types";

// The card that slides in when a live notification arrives.
//
// It has the same look as a row of the bell (coloured icon, coloured stripe
// on the left, the name of the module) so a person recognises it at a glance
// before reading a word: green is a task, violet is a meeting.
export function NotificationToast(props: {
  notification: AppNotification;
  onOpen: () => void;
  onClose: () => void;
}) {
  const notification = props.notification;
  const theme = getNotificationTheme(notification.module);

  return (
    <div className="relative flex w-88 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
      <span className={cn("w-1.5 shrink-0", theme.bar)} />

      <button
        type="button"
        onClick={props.onOpen}
        className="flex min-w-0 flex-1 gap-3 p-3 pr-9 text-left"
      >
        <NotificationIcon module={notification.module} />

        <span className="block min-w-0 flex-1">
          <span
            className={cn(
              "block text-[10px] font-semibold uppercase tracking-wide",
              theme.text
            )}
          >
            {theme.label}
          </span>
          <span className="block text-sm font-semibold">
            {notification.title}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            {notification.message}
          </span>
          <NotificationBy
            type={notification.type}
            actorName={notification.actorName}
            actorPhoto={notification.actorPhoto}
            className="mt-1.5"
          />
        </span>
      </button>

      <button
        type="button"
        aria-label="Close"
        onClick={props.onClose}
        className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
