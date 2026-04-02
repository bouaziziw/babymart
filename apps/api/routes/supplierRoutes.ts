import express from "express";
import {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../controllers/supplierController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(protect, admin, getSuppliers)
  .post(protect, admin, preventReadOnlyActions, createSupplier);
router
  .route("/:id")
  .get(protect, admin, getSupplierById)
  .put(protect, admin, preventReadOnlyActions, updateSupplier)
  .delete(protect, admin, preventReadOnlyActions, deleteSupplier);

export default router;
