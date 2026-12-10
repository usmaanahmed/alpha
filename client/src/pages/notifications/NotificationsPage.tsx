import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { NotificationRow } from "@/components/notifications/NotificationRow";
import { groupNotificationsByDay } from "@/lib/notificationGroups";
import { getNotificationTheme } from "@/lib/notificationTheme";
import {
  useAllNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/types/notification.types";

// The page behind the "See all notifications" link of the bell.
//
// The menu on the topbar shows the five newest lines and nothing else, so
// this is where the sixth one, and everything older than it, still lives.
//
// It is live for free. The socket listener of the bell (useNotificationSocket,
// running in the topbar above this page) throws away everything filed under
// "notifications" the moment the server speaks, and the list of this page is
// filed under exactly that word too. So a task assigned while somebody is
// reading this page appears on top of it by itself, and the "2 mins ago"
// under every line keeps counting on its own as well.
export function NotificationsPage() {
  const navigate = useNavigate();

  // "all" is everything, "unread" is only what has not been opened yet.
  const [filter, setFilter] = useState<"all" | "unread">("all");

  // "all" or the name of one module ("tasks", "meetings"...).
  const [moduleFilter, setModuleFilter] = useState("all");

  const notificationsQuery = useAllNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const notifications = notificationsQuery.data?.notifications || [];
  const unreadCount = notificationsQuery.data?.unreadCount || 0;

  // The modules that really have a notification, with how many each has, so
  // the filter buttons only offer what exists.
  const moduleCounts: Record<string, number> = {};

  for (const notification of notifications) {
    moduleCounts[notification.module] = (moduleCounts[notification.module] || 0) + 1;
  }

  const moduleNames = Object.keys(moduleCounts);

  // Unread first, then the module. Both filters can be on together.
  let visibleNotifications = notifications;

  if (filter === "unread") {
    visibleNotifications = visibleNotifications.filter(
      (notification) => !notification.isRead
    );
  }

  if (moduleFilter !== "all") {
    visibleNotifications = visibleNotifications.filter(
      (notification) => notification.module === moduleFilter
    );
  }

  const groups = groupNotificationsByDay(visibleNotifications);

  // Exactly what the menu does: the line is read now, and we go to the page
  // where the thing itself is waiting.
  function openNotification(notification: AppNotification) {
    if (!notification.isRead) {
      markRead.mutate(notification._id);
    }

    if (notification.link) {
      navigate(notification.link);
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Everything that was created, given to you or answered across the app."
        action={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
            >
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </Button>
          ) : null
        }
      />

      {/* The two views. The unread one carries its own number, because that
          is the question somebody opens this page with: "how much did I
          miss?" */}
      <div className="mb-4 flex gap-2">
        <Button
          size="sm"
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => setFilter("all")}
        >
          All
        </Button>
        <Button
          size="sm"
          variant={filter === "unread" ? "default" : "outline"}
          onClick={() => setFilter("unread")}
        >
          Unread{unreadCount > 0 ? " (" + unreadCount + ")" : ""}
        </Button>
      </div>

      {/* One button per module that has news, each with the colour of its
          module, so the page can be cut down to "only tasks" in one click. */}
      {moduleNames.length > 1 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          <ModuleChip
            label="Every module"
            dotClass=""
            count={notifications.length}
            isActive={moduleFilter === "all"}
            onClick={() => setModuleFilter("all")}
          />
          {moduleNames.map((moduleName) => (
            <ModuleChip
              key={moduleName}
              label={getNotificationTheme(moduleName).label}
              dotClass={getNotificationTheme(moduleName).dot}
              count={moduleCounts[moduleName]}
              isActive={moduleFilter === moduleName}
              onClick={() => setModuleFilter(moduleName)}
            />
          ))}
        </div>
      ) : null}

      <Card className="overflow-hidden p-0">
        {/* The same three answers as the menu: still asking, nothing there,
            or the list. */}
        {notificationsQuery.isLoading ? (
          <p className="px-4 py-12 text-center text-sm text-muted-foreground">
            Loading...
          </p>
        ) : visibleNotifications.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <Bell className="mx-auto h-7 w-7 text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">
              {filter === "unread"
                ? "You have read everything"
                : "No notifications yet"}
            </p>
            <p className="text-xs text-muted-foreground/70">
              Anything created or given to you across the app lands here.
            </p>
          </div>
        ) : (
          <div>
            {groups.map((group) => (
              <div key={group.label}>
                <p className="border-y bg-muted/50 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground first:border-t-0">
                  {group.label}
                  <span className="ml-2 font-normal normal-case tracking-normal">
                    {group.notifications.length}
                  </span>
                </p>

                <div className="divide-y">
                  {group.notifications.map((notification) => (
                    <NotificationRow
                      key={notification._id}
                      notification={notification}
                      onOpen={openNotification}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// One filter button of the module row.
function ModuleChip(props: {
  label: string;
  dotClass: string;
  count: number;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
        props.isActive
          ? "border-foreground bg-foreground text-background"
          : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {props.dotClass ? (
        <span className={cn("h-2 w-2 rounded-full", props.dotClass)} />
      ) : null}
      {props.label}
      <span className="opacity-70">{props.count}</span>
    </button>
  );
}
