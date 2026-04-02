import express from "express";
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications,
  createTestNotification,
  sendBulkNotification,
  getBulkSends,
  getUsersForNotification,
  getNotificationStats,
} from "../controllers/notificationController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// User notification routes
router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);
router.put("/read-all", preventReadOnlyActions, markAllAsRead);
router.put("/:id/read", preventReadOnlyActions, markAsRead);
router.delete("/:id", preventReadOnlyActions, deleteNotification);
router.delete("/", preventReadOnlyActions, deleteAllNotifications);

// Test endpoint - create a test notification (development only)
router.post("/test", preventReadOnlyActions, createTestNotification);

// Admin-only routes
router.post(
  "/admin/bulk-send",
  admin,
  preventReadOnlyActions,
  sendBulkNotification,
);
router.get("/admin/bulk-sends", admin, getBulkSends);
router.get("/admin/users", admin, getUsersForNotification);
router.get("/admin/stats", admin, getNotificationStats);

export default router;
