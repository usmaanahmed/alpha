import type { AppNotification } from "@/types/notification.types";

// One heading of the panel and the notifications that belong under it.
export interface NotificationGroup {
  label: string;
  notifications: AppNotification[];
}

// Midnight of a day, so two moments of the same day compare as equal.
function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

// Put the notifications under Today, Yesterday, Earlier this week and Older.
//
// The list arrives newest first and keeps that order inside every group.
// A group with nothing in it is not returned, so the panel never shows an
// empty heading.
export function groupNotificationsByDay(
  notifications: AppNotification[]
): NotificationGroup[] {
  const oneDay = 24 * 60 * 60 * 1000;
  const todayStart = startOfDay(new Date());

  const today: AppNotification[] = [];
  const yesterday: AppNotification[] = [];
  const thisWeek: AppNotification[] = [];
  const older: AppNotification[] = [];

  for (const notification of notifications) {
    const dayStart = startOfDay(new Date(notification.createdAt));

    if (dayStart >= todayStart) {
      today.push(notification);
    } else if (dayStart >= todayStart - oneDay) {
      yesterday.push(notification);
    } else if (dayStart >= todayStart - 6 * oneDay) {
      thisWeek.push(notification);
    } else {
      older.push(notification);
    }
  }

  const groups: NotificationGroup[] = [
    { label: "Today", notifications: today },
    { label: "Yesterday", notifications: yesterday },
    { label: "Earlier this week", notifications: thisWeek },
    { label: "Older", notifications: older },
  ];

  return groups.filter((group) => group.notifications.length > 0);
}
