import { TimeAgo } from "@/components/common/TimeAgo";
import { NotificationIcon } from "@/components/notifications/NotificationIcon";
import { NotificationBy } from "@/components/notifications/NotificationBy";
import { getNotificationTheme } from "@/lib/notificationTheme";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/notification.types";

// One notification, drawn the same way in the bell menu and on the page.
//
// An unread row has a stripe in the colour of its module on the left edge
// and a very light tint behind it. A read row is plain.
export function NotificationRow(props: {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  // The bell menu is small, so it cuts a long message to two lines. The page
  // has room and shows all of it.
  shortMessage?: boolean;
}) {
  const notification = props.notification;
  const theme = getNotificationTheme(notification.module);

  return (
    <button
      type="button"
      onClick={() => props.onOpen(notification)}
      className={cn(
        "relative flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60",
        !notification.isRead && theme.tint
      )}
    >
      {!notification.isRead ? (
        <span className={cn("absolute inset-y-0 left-0 w-1", theme.bar)} />
      ) : null}

      <NotificationIcon module={notification.module} />

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm",
            notification.isRead ? "font-medium" : "font-semibold"
          )}
        >
          {notification.title}
        </p>

        <p
          className={cn(
            "text-xs text-muted-foreground",
            props.shortMessage && "line-clamp-2"
          )}
        >
          {notification.message}
        </p>

        <NotificationBy
          type={notification.type}
          actorName={notification.actorName}
          actorPhoto={notification.actorPhoto}
          className="mt-1 max-w-full"
        />
      </div>

      {/* The module name in its own colour, and the time under it. */}
      <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
        <span
          className={cn(
            "text-[10px] font-semibold uppercase tracking-wide",
            theme.text
          )}
        >
          {theme.label}
        </span>
        <TimeAgo
          value={notification.createdAt}
          className="text-[11px] text-muted-foreground/70"
        />
      </div>
    </button>
  );
}
