import express from "express";
import {
  getWebsiteConfigs,
  getConfigsByPageType,
  getWebsiteConfigById,
  createWebsiteConfig,
  updateWebsiteConfig,
  deleteWebsiteConfig,
  reorderWebsiteConfigs,
  toggleConfigStatus,
} from "../controllers/websiteConfigController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

// Public routes
router.get("/page/:pageType", getConfigsByPageType);

// Protected admin routes
router.use(protect);
router.use(admin);

router
  .route("/")
  .get(getWebsiteConfigs)
  .post(preventReadOnlyActions, createWebsiteConfig);

router.put("/reorder", preventReadOnlyActions, reorderWebsiteConfigs);

router
  .route("/:id")
  .get(getWebsiteConfigById)
  .put(preventReadOnlyActions, updateWebsiteConfig)
  .delete(preventReadOnlyActions, deleteWebsiteConfig);

router.patch("/:id/toggle", preventReadOnlyActions, toggleConfigStatus);

export default router;
