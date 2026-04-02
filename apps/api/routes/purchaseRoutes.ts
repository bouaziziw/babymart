import express from "express";
import {
  getPurchases,
  getPurchaseById,
  createPurchaseRequisition,
  updatePurchaseStatus,
  updatePurchase,
  deletePurchase,
  getPurchaseStats,
} from "../controllers/purchaseController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(admin);

router
  .route("/")
  .get(getPurchases)
  .post(preventReadOnlyActions, createPurchaseRequisition);

router.get("/stats", getPurchaseStats);

router
  .route("/:id")
  .get(getPurchaseById)
  .put(preventReadOnlyActions, updatePurchase)
  .delete(preventReadOnlyActions, deletePurchase);

router.put("/:id/status", preventReadOnlyActions, updatePurchaseStatus);

export default router;
