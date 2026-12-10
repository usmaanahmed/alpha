import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import {
  getMyNotificationsRequest,
  getAllMyNotificationsRequest,
  markNotificationReadRequest,
  markAllNotificationsReadRequest,
} from "@/api/notification.api";
import { getErrorMessage } from "@/api/axiosClient";
import { connectSocket } from "@/lib/socket";
import { NotificationToast } from "@/components/notifications/NotificationToast";
import type { AppNotification } from "@/types/notification.types";

// How often the bell asks the server again even when the socket is silent.
const SAFETY_NET_MILLISECONDS = 30000;

// The five newest notifications plus the unread count.
export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: getMyNotificationsRequest,
    // The socket is the fast way, this is the safety net: if the line is
    // down for any reason the bell still catches up within half a minute,
    // and right away when the person comes back to the tab.
    refetchInterval: SAFETY_NET_MILLISECONDS,
    refetchOnWindowFocus: true,
  });
}

// The whole list, for the "All notifications" page.
//
// The key starts with the same word "notifications" as the query above, and
// that is on purpose: invalidateQueries({ queryKey: ["notifications"] })
// matches every key that STARTS with it, so the one line the socket already
// runs refreshes the bell and this page together. The page is live without
// writing a single extra listener for it.
export function useAllNotifications() {
  return useQuery({
    queryKey: ["notifications", "all"],
    queryFn: getAllMyNotificationsRequest,
    refetchInterval: SAFETY_NET_MILLISECONDS,
    refetchOnWindowFocus: true,
  });
}

// Open one notification. The menu closes and the page changes right after,
// so there is no toast here: it would say something the user already sees.
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationReadRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsReadRequest,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

// How long a notification toast stays on the screen. Twenty seconds.
const TOAST_MILLISECONDS = 20000;

// This is the part that makes the bell live.
//
// The socket line is already open (see lib/socket.ts). Here we simply say:
// "when a message called 'notification' arrives, do these two things".
//   1. read the list again, so the bell and its menu show the new line,
//   2. show a small toast, so the person notices even if they were
//      looking at another corner of the screen.
//
// Nothing on this page is reloaded and nobody presses F5: the server spoke
// first, and React only redrew the parts that changed.
export function useNotificationSocket() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // navigate gets a new identity on every page change. Keeping it in a ref
  // lets the socket listener below stay the same one for as long as the
  // person is logged in, instead of being taken off and put back each time.
  const navigateRef = useRef(navigate);

  useEffect(() => {
    navigateRef.current = navigate;
  }, [navigate]);

  useEffect(() => {
    const socket = connectSocket();

    function onNotification(notification: AppNotification) {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });

      // The lists of the module itself (the task board, the cheque table...)
      // are not reloaded here. They have their own channel: useLiveUpdates(),
      // which the dashboard frame runs for every page. Two systems, one job
      // each: this one is the bell, that one is the screen.
      //
      // The toast is a small card in the colour of its module (green task,
      // violet meeting...), see NotificationToast. It stays twenty seconds
      // instead of the four a normal toast gets: it reports what SOMEBODY ELSE
      // did, so it has to survive being noticed late. Clicking it opens the
      // page of the news, and the x puts it away.
      toast.custom(
        (toastId) => (
          <NotificationToast
            notification={notification}
            onClose={() => toast.dismiss(toastId)}
            onOpen={() => {
              toast.dismiss(toastId);

              // Opening it counts as reading it.
              markNotificationReadRequest(notification._id)
                .then(() => {
                  queryClient.invalidateQueries({ queryKey: ["notifications"] });
                })
                .catch(() => {});

              if (notification.link) {
                navigateRef.current(notification.link);
              }
            }}
          />
        ),
        { duration: TOAST_MILLISECONDS }
      );
    }

    socket.on("notification", onNotification);

    // React runs this when the component leaves the screen. We only stop
    // LISTENING here, we do not close the line: the line belongs to the
    // whole app and is closed on logout.
    return () => {
      socket.off("notification", onNotification);
    };
  }, [queryClient]);
}
