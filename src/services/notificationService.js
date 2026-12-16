import { api } from "@/lib/api";

export const notificationService = {
  async getNotifications({ filter = "all", page = 1, limit = 20 } = {}) {
    const { data } = await api.get("/notifications", {
      params: { filter, page, limit },
    });
    return data;
  },

  async getUnreadCount() {
    const { data } = await api.get("/notifications/unread-count");
    return data?.unreadCount ?? 0;
  },

  async markAsRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data;
  },

  async markAllAsRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data;
  },

  async deleteNotification(id) {
    const { data } = await api.delete(`/notifications/${id}`);
    return data;
  },

  async clearAll() {
    const { data } = await api.delete("/notifications");
    return data;
  },
};
