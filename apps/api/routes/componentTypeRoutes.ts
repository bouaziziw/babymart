import express from "express";
import {
  getComponentTypes,
  getComponentTypeById,
  createComponentType,
  updateComponentType,
  deleteComponentType,
  toggleComponentTypeStatus,
} from "../controllers/componentTypeController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getComponentTypes);
router.get("/:id", getComponentTypeById);

// Admin routes
router.post("/", protect, admin, preventReadOnlyActions, createComponentType);
router.put("/:id", protect, admin, preventReadOnlyActions, updateComponentType);
router.delete("/:id", protect, admin, preventReadOnlyActions, deleteComponentType);
router.patch("/:id/toggle", protect, admin, preventReadOnlyActions, toggleComponentTypeStatus);

export default router;
