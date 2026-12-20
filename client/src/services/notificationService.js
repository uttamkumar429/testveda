import api from "./api";

class NotificationService {
  async getNotifications({
    page = 1,
    limit = 10,
    unreadOnly = false,
    type = "",
  } = {}) {
    const params = { page, limit, unreadOnly };
    if (type && type !== "ALL") {
      params.type = type;
    }
    const { data } = await api.get("/student/notifications", { params });
    return data;
  }

  async getUnreadCount() {
    const { data } = await api.get("/student/notifications/unread-count");
    return data;
  }

  async markAsRead(notificationId) {
    if (!notificationId) {
      throw new Error("Notification ID is required.");
    }
    const { data } = await api.patch(
      `/student/notifications/${notificationId}/read`
    );
    return data;
  }

  async markAllAsRead() {
    const { data } = await api.patch("/student/notifications/read-all");
    return data;
  }

  async deleteNotification(notificationId) {
    const { data } = await api.delete(
      `/student/notifications/${notificationId}`
    );
    return data;
  }

  async clearReadNotifications() {
    const { data } = await api.delete("/student/notifications/clear-read");
    return data;
  }

  async sendAdminBroadcast(payload) {
    const { data } = await api.post(
      "/student/notifications/admin/broadcast",
      payload
    );
    return data;
  }
}

const notificationService = new NotificationService();
export default notificationService;
