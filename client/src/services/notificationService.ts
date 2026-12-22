import type { AppNotification } from "../types";
import { api } from "./api";

export const notificationService = {
  getAll: async (): Promise<{
    notifications: AppNotification[];
    unreadCount: number;
  }> => {
    const res = await api.get("./notifications");
    return {
      notifications: res.data.notifications,
      unreadCount: res.data.unreadCount,
    };
  },

  markAllRead: async (): Promise<void> => {
    await api.patch("/notifications/read-all");
  },
};
