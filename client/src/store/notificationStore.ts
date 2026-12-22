import { create } from "zustand";
import type { AppNotification } from "../types";
import { notificationService } from "../services/notificationService";

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  fetchNotifications: () => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,

  fetchNotifications: async () => {
    try {
      const data = await notificationService.getAll();
      set(data);
    } catch (error) {
      // Bell is best-effort; a failed fetch just leaves the last state.
    }
  },

  markAllRead: async () => {
    if (get().unreadCount === 0) return;
    const now = new Date().toISOString();
    set((state) => ({
      unreadCount: 0,
      notifications: state.notifications.map((n) =>
        n.readAt ? n : { ...n, readAt: now },
      ),
    }));
    try {
      await notificationService.markAllRead();
    } catch {
      get().fetchNotifications();
    }
  },
}));
