import express from "express";
import {
  getSocialMediaLinks,
  getSocialMediaAdmin,
  getSocialMediaById,
  createSocialMedia,
  updateSocialMedia,
  deleteSocialMedia,
} from "../controllers/socialMediaController.js";
import { protect, admin } from "../middleware/authMiddleware.js";
import { preventReadOnlyActions } from "../middleware/readOnlyMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(getSocialMediaLinks)
  .post(protect, admin, preventReadOnlyActions, createSocialMedia);
router.route("/admin").get(protect, admin, getSocialMediaAdmin);

router
  .route("/:id")
  .get(protect, admin, getSocialMediaById)
  .put(protect, admin, preventReadOnlyActions, updateSocialMedia)
  .delete(protect, admin, preventReadOnlyActions, deleteSocialMedia);

export default router;
