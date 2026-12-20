import { createAsyncThunk } from "@reduxjs/toolkit";
import notificationService from "../../services/notificationService";

const getErrorMessage = (error, fallbackMessage) => {
  const message = error?.response?.data?.message || error?.message;
  if (Array.isArray(message)) return message.join(", ");
  return message || fallbackMessage;
};

export const fetchNotifications = createAsyncThunk(
  "studentNotification/fetchNotifications",
  async (
    { page = 1, limit = 10, unreadOnly = false, type = "" } = {},
    { rejectWithValue }
  ) => {
    try {
      return await notificationService.getNotifications({
        page,
        limit,
        unreadOnly,
        type,
      });
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch notifications.")
      );
    }
  }
);

export const fetchUnreadCount = createAsyncThunk(
  "studentNotification/fetchUnreadCount",
  async (_, { rejectWithValue }) => {
    try {
      return await notificationService.getUnreadCount();
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to fetch unread notification count.")
      );
    }
  }
);

export const markNotificationAsRead = createAsyncThunk(
  "studentNotification/markAsRead",
  async (notificationId, { rejectWithValue }) => {
    if (!notificationId) {
      return rejectWithValue("Notification ID is required.");
    }
    try {
      return await notificationService.markAsRead(notificationId);
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to mark notification as read.")
      );
    }
  }
);

export const markAllNotificationsAsRead = createAsyncThunk(
  "studentNotification/markAllAsRead",
  async (_, { rejectWithValue }) => {
    try {
      return await notificationService.markAllAsRead();
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, "Failed to mark notifications as read.")
      );
    }
  }
);
