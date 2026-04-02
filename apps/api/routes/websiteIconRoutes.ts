import express from "express";
import {
  getWebsiteIcons,
  getWebsiteIconByKey,
  createWebsiteIcon,
  updateWebsiteIcon,
  deleteWebsiteIcon,
  getIconsByCategory,
} from "../controllers/websiteIconController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";
import upload, { handleMulterError } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getWebsiteIcons);
router.get("/key/:key", getWebsiteIconByKey);
router.get("/category/:category", getIconsByCategory);

// Protected routes (Admin only)
router.post(
  "/",
  protect,
  admin,
  preventReadOnlyActions,
  upload.single("image"),
  handleMulterError,
  createWebsiteIcon,
);
router.put(
  "/:id",
  protect,
  admin,
  preventReadOnlyActions,
  upload.single("image"),
  handleMulterError,
  updateWebsiteIcon,
);
router.delete(
  "/:id",
  protect,
  admin,
  preventReadOnlyActions,
  deleteWebsiteIcon,
);

export default router;
