import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { NotificationRow } from "@/components/notifications/NotificationRow";
import { groupNotificationsByDay } from "@/lib/notificationGroups";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  useNotificationSocket,
} from "@/hooks/useNotifications";
import { useAuth } from "@/context/AuthContext";
import { getHomePath } from "@/types/auth.types";
import type { AppNotification } from "@/types/notification.types";

// The bell of the topbar.
//
// It is drawn once, inside the frame that holds every page after the login,
// so it is on the screen the whole time the person is using the app. That is
// exactly what a live notification needs: something that never leaves.
//
// Three things work together here:
// - useNotifications() reads the five newest lines from the server,
// - useNotificationSocket() listens on the open socket line, and reads them
//   again the moment the server says a new one arrived,
// - <TimeAgo /> rewrites "just now" into "2 min ago" while nobody touches
//   anything.
export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  // The page is mounted once under every root of the app (/owner,
  // /organization, /employee), so the link is built from the role instead of
  // being written by hand.
  const allNotificationsPath =
    getHomePath(user?.role || "employee") + "/notifications";

  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  // This is the line that makes the whole thing live.
  useNotificationSocket();

  const notifications = notificationsQuery.data?.notifications || [];
  const unreadCount = notificationsQuery.data?.unreadCount || 0;

  // Today / Yesterday / Earlier this week / Older, newest first.
  const groups = groupNotificationsByDay(notifications);

  // A person clicked one line: it is read now, the menu closes and we go to
  // the page where the task is waiting.
  function openNotification(notification: AppNotification) {
    if (!notification.isRead) {
      markRead.mutate(notification._id);
    }

    setIsOpen(false);

    if (notification.link) {
      navigate(notification.link);
    }
  }

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);

        // Opening the menu always reads the list again, so what the person
        // sees is never older than the moment they looked.
        if (open) {
          notificationsQuery.refetch();
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <Bell className="h-5 w-5" />

          {/* The red badge. It is only drawn when there is something to
              count, so a bell with nothing new stays calm.
              More than nine becomes "9+", otherwise a big number would
              break out of the little circle. */}
          {unreadCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        // p-0 because the rows go edge to edge, and every row draws its own
        // padding. On a phone the menu takes the width of the screen minus
        // the padding around the page.
        className="w-[calc(100vw-2rem)] p-0 sm:w-[26rem]"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">Notifications</p>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                {unreadCount} new
              </span>
            ) : null}
          </div>

          {unreadCount > 0 ? (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </Button>
          ) : null}
        </div>

        {/* Three different things can be true, so there are three answers:
            we are still asking the server, there is nothing at all, or we
            have the list. */}
        {notificationsQuery.isLoading ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Loading...
          </p>
        ) : notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell className="mx-auto h-6 w-6 text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">
              No notifications yet
            </p>
            <p className="text-xs text-muted-foreground/70">
              Anything created or given to you across the app lands here.
            </p>
          </div>
        ) : (
          <div className="max-h-[28rem] overflow-y-auto">
            {groups.map((group) => (
              <div key={group.label}>
                {/* The heading of the day. It stays at the top while the
                    rows of its day scroll under it. */}
                <p className="sticky top-0 z-10 border-y bg-muted/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground backdrop-blur first:border-t-0">
                  {group.label}
                </p>

                <div className="divide-y">
                  {group.notifications.map((notification) => (
                    <NotificationRow
                      key={notification._id}
                      notification={notification}
                      onOpen={openNotification}
                      shortMessage
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* The way out of the menu.
            The menu only ever holds the five newest lines, so without this
            link the sixth one would be lost for good. It is drawn even when
            the list is empty, because the page is also where somebody goes
            to read what they already opened. */}
        <div className="border-t p-1">
          <Button
            variant="ghost"
            className="w-full justify-center text-xs font-medium text-muted-foreground"
            onClick={() => {
              setIsOpen(false);
              navigate(allNotificationsPath);
            }}
          >
            See all notifications
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
