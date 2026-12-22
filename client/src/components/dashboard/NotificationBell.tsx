import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useNotificationStore } from "../../store/notificationStore";
import { timeAgo } from "../../utils/dates";
import type { AppNotification } from "../../types";

interface NotificationBellProps {
  onSelect: (notification: AppNotification) => void;
}

export default function NotificationBell({ onSelect }: NotificationBellProps) {
  const { notifications, unreadCount, fetchNotifications, markAllRead } =
    useNotificationStore();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) markAllRead();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={toggle}
        title="Notifications"
        aria-label="Notifications"
        className="relative rounded-lg border border-gray-700 px-3 py-2 text-gray-300 transition-colors hover:bg-gray-800 cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 cursor-default"
          />
          <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] rounded-xl border border-gray-800 bg-gray-900 shadow-2xl">
            <p className="border-b border-gray-800 px-4 py-3 text-sm font-semibold text-white">
              Notifications
            </p>
            {notifications.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-gray-500">
                No notifications yet. When someone @mentions you in a comment,
                it will show up here.
              </p>
            ) : (
              <ul className="max-h-96 overflow-y-auto">
                {notifications.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelect(n);
                      }}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-gray-800 cursor-pointer"
                    >
                      <p className="text-sm text-gray-200">
                        <span className="font-medium text-white">
                          {n.actor.name}
                        </span>
                        mentioned you in{" "}
                        <span className="font-medium text-blue-400">
                          {n.task.key}
                        </span>
                      </p>
                      <p className="mt-0.5 truncate text-xs text-gray-400">
                        {n.task.title} · {n.project.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-500">
                        {timeAgo(n.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
