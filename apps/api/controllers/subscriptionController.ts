import asyncHandler from "express-async-handler";
import { Request, Response } from "express";
import Subscription from "../models/subscriptionModel.js";
import { AuthRequest } from "../types/express.js";

// @desc    Subscribe to newsletter
// @route   POST /api/subscriptions/subscribe
// @access  Public
export const subscribe = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email, source = "other", preferences = {} } = req.body;

    if (!email) {
      res.status(400);
      throw new Error("Email is required");
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400);
      throw new Error("Invalid email format");
    }

    // Get IP and User Agent for tracking
    const ipAddress = req.ip || req.socket.remoteAddress;
    const userAgent = req.get("user-agent");

    // Check if already subscribed
    const existingSubscription = await Subscription.findOne({ email });

    if (existingSubscription) {
      if (existingSubscription.status === "active") {
        res.status(200).json({
          success: true,
          message: "You are already subscribed to our newsletter",
          subscription: {
            email: existingSubscription.email,
            subscribedAt: existingSubscription.subscribedAt,
          },
        });
        return;
      } else {
        // Reactivate unsubscribed user
        existingSubscription.status = "active";
        existingSubscription.unsubscribedAt = null;
        existingSubscription.subscribedAt = new Date();
        existingSubscription.preferences = {
          ...existingSubscription.preferences,
          ...preferences,
        };
        await existingSubscription.save();

        res.status(200).json({
          success: true,
          message: "Welcome back! Your subscription has been reactivated",
          subscription: {
            email: existingSubscription.email,
            subscribedAt: existingSubscription.subscribedAt,
          },
        });
        return;
      }
    }

    // Create new subscription
    const subscription = await Subscription.create({
      email,
      source,
      preferences: {
        newsletter: preferences.newsletter !== false,
        promotions: preferences.promotions !== false,
        newProducts: preferences.newProducts !== false,
      },
      ipAddress,
      userAgent,
    });

    res.status(201).json({
      success: true,
      message: "Successfully subscribed to newsletter",
      subscription,
    });
    return;
  },
);

// @desc    Unsubscribe from newsletter
// @route   POST /api/subscriptions/unsubscribe
// @access  Public
export const unsubscribe = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;

    if (!email) {
      res.status(400);
      throw new Error("Email is required");
    }

    const subscription = await Subscription.findOne({ email });

    if (!subscription) {
      res.status(404);
      throw new Error("Email not found in our subscription list");
    }

    if (subscription.status === "unsubscribed") {
      res.status(200).json({
        success: true,
        message: "Subscription preferences updated",
      });
      return;
    }

    subscription.status = "unsubscribed";
    subscription.unsubscribedAt = new Date();
    await subscription.save();

    res.status(200).json({
      success: true,
      message: "You have been unsubscribed from our newsletter",
    });
    return;
  },
);

// @desc    Get all subscriptions (Admin only)
// @route   GET /api/subscriptions
// @access  Private/Admin
export const getSubscriptions = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      status,
      source,
      search,
      page = "1",
      limit = "20",
    } = req.query as any;

    const query: any = {};

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by source
    if (source) {
      query.source = source;
    }

    // Search by email
    if (search) {
      query.email = { $regex: search, $options: "i" };
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const subscriptions = await Subscription.find(query)
      .sort({ createdAt: -1 } as any)
      .skip(skip)
      .limit(limitNum);

    const total = await Subscription.countDocuments(query);

    res.json({
      success: true,
      subscriptions,
      total,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  },
);

// @desc    Get subscription stats (Admin only)
// @route   GET /api/subscriptions/stats
// @access  Private/Admin
export const getSubscriptionStats = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const total = await Subscription.countDocuments();
    const active = await Subscription.countDocuments({ status: "active" });
    const unsubscribed = await Subscription.countDocuments({
      status: "unsubscribed",
    });

    // Get count by source
    const modalCount = await Subscription.countDocuments({
      source: "modal",
      status: "active",
    });
    const footerCount = await Subscription.countDocuments({
      source: "footer",
      status: "active",
    });
    const manualCount = await Subscription.countDocuments({
      source: "manual",
      status: "active",
    });

    // Get recent growth (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentGrowth = await Subscription.countDocuments({
      status: "active",
      createdAt: { $gte: thirtyDaysAgo },
    });

    res.json({
      success: true,
      total,
      active,
      unsubscribed,
      modal: modalCount,
      footer: footerCount,
      manual: manualCount,
      recentGrowth,
    });
  },
);

// @desc    Delete subscription (Admin only)
// @route   DELETE /api/subscriptions/:id
// @access  Private/Admin
export const deleteSubscription = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const subscription = await Subscription.findById(req.params.id);

    if (!subscription) {
      res.status(404);
      throw new Error("Subscription not found");
    }

    await subscription.deleteOne();

    res.json({
      success: true,
      message: "Subscription deleted successfully",
    });
  },
);
