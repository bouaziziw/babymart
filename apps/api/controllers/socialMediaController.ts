import asyncHandler from "express-async-handler";
import { Request, Response } from "express";
import SocialMedia from "../models/socialMediaModel.js";
import uploadService from "../config/uploadService.js";
import { AuthRequest } from "../types/express.js";

// @desc    Get all active social media links (for public display)
// @route   GET /api/social-media
// @access  Public
const getSocialMediaLinks = asyncHandler(
  async (req: Request, res: Response) => {
    const socialMedia = await SocialMedia.find({ isActive: true })
      .select("-apiKey -apiSecret -accessToken -webhookUrl") // Exclude sensitive data
      .sort({ displayOrder: 1 } as any);

    res.json(socialMedia);
  },
);

// @desc    Get all social media links for admin with advanced filtering
// @route   GET /api/social-media/admin
// @access  Private (Admin)
const getSocialMediaAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      page = "1",
      perPage = "10",
      sortOrder = "desc",
      search,
      platform,
    } = req.query as any;

    const pageNum = parseInt(page);
    const perPageNum = parseInt(perPage);

    // Validate page and perPage
    if (pageNum < 1 || perPageNum < 1) {
      res.status(400);
      throw new Error("Page and perPage must be positive integers");
    }

    // Validate sortOrder
    if (!["asc", "desc"].includes(sortOrder)) {
      res.status(400);
      throw new Error('Sort order must be "asc" or "desc"');
    }

    // Build filter object
    const filter: any = {};

    // Search filter
    if (search && (search as string).trim()) {
      filter.$or = [
        { name: { $regex: (search as string).trim(), $options: "i" } },
        { platform: { $regex: (search as string).trim(), $options: "i" } },
      ];
    }

    // Platform filter
    if (platform && platform !== "all") {
      filter.platform = platform;
    }

    const skip = (pageNum - 1) * perPageNum;
    const total = await SocialMedia.countDocuments(filter);
    const sortValue = sortOrder === "asc" ? 1 : -1;

    const socialMedia = await SocialMedia.find(filter)
      .skip(skip)
      .limit(perPageNum)
      .sort({ createdAt: sortValue } as any);

    const totalPages = Math.ceil(total / perPageNum);

    res.json({
      socialMedia,
      total,
      page: pageNum,
      perPage: perPageNum,
      totalPages,
    });
  },
);

// @desc    Get social media by ID
// @route   GET /api/social-media/:id
// @access  Private (Admin)
const getSocialMediaById = asyncHandler(async (req: Request, res: Response) => {
  const socialMedia = await SocialMedia.findById(req.params.id);

  if (socialMedia) {
    res.json(socialMedia);
  } else {
    res.status(404);
    throw new Error("Social media not found");
  }
});

// @desc    Create a social media link
// @route   POST /api/social-media
// @access  Private/Admin
const createSocialMedia = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      name,
      platform,
      href,
      icon,
      displayOrder,
      isActive,
      apiKey,
      apiSecret,
      accessToken,
      webhookUrl,
      description,
    } = req.body;

    const socialMediaExists = await SocialMedia.findOne({ name });

    if (socialMediaExists) {
      res.status(400);
      throw new Error("Social media with this name already exists");
    }

    let iconUrl = "";
    if (icon) {
      const result = await uploadService.uploadImage(icon, {
        folder: "social-media",
        originalName: `social_${name.replace(/\s+/g, "_").toLowerCase()}.jpg`,
      });
      iconUrl = result.url;
    }

    const socialMedia = await SocialMedia.create({
      name,
      platform,
      href,
      icon: iconUrl || undefined,
      displayOrder: displayOrder || 0,
      isActive: isActive !== undefined ? isActive : true,
      apiKey: apiKey || undefined,
      apiSecret: apiSecret || undefined,
      accessToken: accessToken || undefined,
      webhookUrl: webhookUrl || undefined,
      description: description || undefined,
    });

    if (socialMedia) {
      res.status(201).json(socialMedia);
    } else {
      res.status(400);
      throw new Error("Invalid social media data");
    }
  },
);

// @desc    Update a social media link
// @route   PUT /api/social-media/:id
// @access  Private/Admin
const updateSocialMedia = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      name,
      platform,
      href,
      icon,
      displayOrder,
      isActive,
      apiKey,
      apiSecret,
      accessToken,
      webhookUrl,
      description,
    } = req.body;

    const socialMedia = await SocialMedia.findById(req.params.id);

    if (socialMedia) {
      socialMedia.name = name || socialMedia.name;
      socialMedia.platform = platform || socialMedia.platform;
      socialMedia.href = href || socialMedia.href;
      socialMedia.displayOrder =
        displayOrder !== undefined ? displayOrder : socialMedia.displayOrder;
      socialMedia.isActive =
        isActive !== undefined ? isActive : socialMedia.isActive;
      socialMedia.apiKey = apiKey !== undefined ? apiKey : socialMedia.apiKey;
      socialMedia.apiSecret =
        apiSecret !== undefined ? apiSecret : socialMedia.apiSecret;
      socialMedia.accessToken =
        accessToken !== undefined ? accessToken : socialMedia.accessToken;
      socialMedia.webhookUrl =
        webhookUrl !== undefined ? webhookUrl : socialMedia.webhookUrl;
      socialMedia.description =
        description !== undefined ? description : socialMedia.description;

      if (icon !== undefined) {
        if (icon) {
          const result = await uploadService.replaceImage(
            icon,
            socialMedia.icon,
            {
              folder: "social-media",
              originalName: `social_${(name || socialMedia.name)
                .replace(/\s+/g, "_")
                .toLowerCase()}.jpg`,
            },
          );
          socialMedia.icon = result.url;
        } else {
          // Delete old icon if clearing the field
          if (socialMedia.icon) {
            try {
              await uploadService.deleteImage(socialMedia.icon);
            } catch (error: any) {
              console.error(
                `Failed to delete old social media icon: ${error.message}`,
              );
            }
          }
          socialMedia.icon = "";
        }
      }

      const updatedSocialMedia = await socialMedia.save();
      res.json(updatedSocialMedia);
    } else {
      res.status(404);
      throw new Error("Social media not found");
    }
  },
);

// @desc    Delete a social media link
// @route   DELETE /api/social-media/:id
// @access  Private/Admin
const deleteSocialMedia = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const socialMedia = await SocialMedia.findById(req.params.id);

    if (socialMedia) {
      // Delete associated icon before deleting the social media
      if (socialMedia.icon) {
        try {
          await uploadService.deleteImage(socialMedia.icon);
          console.log(
            `Successfully deleted social media icon: ${socialMedia.icon}`,
          );
        } catch (error: any) {
          console.error(`Failed to delete social media icon: ${error.message}`);
          // Continue with deletion even if icon deletion fails
        }
      }

      await socialMedia.deleteOne();
      res.json({
        message: "Social media and associated icon removed successfully",
        deletedIcon: socialMedia.icon || null,
      });
    } else {
      res.status(404);
      throw new Error("Social media not found");
    }
  },
);

export {
  getSocialMediaLinks,
  getSocialMediaAdmin,
  getSocialMediaById,
  createSocialMedia,
  updateSocialMedia,
  deleteSocialMedia,
};
