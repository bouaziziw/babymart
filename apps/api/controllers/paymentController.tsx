import Stripe from "stripe";
import asyncHandler from "express-async-handler";
import { Request, Response } from "express";
import Order from "../models/orderModel.js";
import { AuthRequest } from "../types/express.js";

// Initialize Stripe with secret key
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "stripe-secret-key");

// @desc    Create payment intent
// @route   POST /api/payments/create-intent
// @access  Private
export const createPaymentIntent = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.body) {
        res.status(400).json({
          success: false,
          message: "Request body is missing",
        });
        return;
      }

      const { orderId, amount, currency = "usd" } = req.body;

      if (!orderId || !amount) {
        res.status(400).json({
          success: false,
          message: "Order ID and amount are required",
        });
        return;
      }

      const order: any = await Order.findById(orderId);
      if (!order) {
        res.status(404).json({
          success: false,
          message: "Order not found",
        });
        return;
      }

      if (
        !req.user ||
        (order.userId._id || order.userId).toString() !==
          req.user._id.toString()
      ) {
        res.status(403).json({
          success: false,
          message: "Not authorized to pay for this order",
        });
        return;
      }

      if (order.status === "paid" || order.isPaid) {
        res.status(400).json({
          success: false,
          message: "This order has already been paid",
        });
        return;
      }

      const amountInCents = Math.round(amount * 100);

      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency: currency.toLowerCase(),
        metadata: {
          orderId: orderId.toString(),
          userId: req.user._id.toString(),
          userEmail: req.user.email || "",
        },
        payment_method_types: ["card"],
        description: `Payment for Baby Shop Order #${orderId
          .slice(-8)
          .toUpperCase()}`,
      });

      res.status(200).json({
        success: true,
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        message: "Payment intent created successfully",
      });
    } catch (error: any) {
      console.error("❌ Create payment intent error:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to create payment intent",
      });
    }
  },
);

// @desc    Handle Stripe webhook (for production use)
// @route   POST /api/payments/webhook
// @access  Public (Stripe webhook)
export const handleStripeWebhook = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    // For development - skip signature verification completely
    // In production, you'll need to set up proper raw body handling for webhooks
    if (process.env.NODE_ENV === "production") {
      const sig = req.headers["stripe-signature"];
      const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

      if (!endpointSecret) {
        console.error("❌ STRIPE_WEBHOOK_SECRET not configured");
        res.status(400).send("Webhook secret not configured");
        return;
      }

      try {
        // This would need raw body in production
        const event = stripe.webhooks.constructEvent(
          req.body,
          sig as string,
          endpointSecret,
        );
        // Handle the verified event...
      } catch (err: any) {
        console.error("❌ Webhook signature verification failed:", err.message);
        res.status(400).send(`Webhook Error: ${err.message}`);
        return;
      }
    } else {
      // Development mode: simulate webhook events for testing

      // For now, just acknowledge the webhook

      // Handle common Stripe events even in development
      if (req.body && req.body.type) {
        const event = req.body;

        switch (event.type) {
          case "payment_intent.succeeded":
            const paymentIntent = event.data.object;

            // Update order status in database
            const orderId = paymentIntent.metadata.orderId;
            if (orderId) {
              try {
                // Get payment method details from Stripe
                let cardBrand = null;
                let cardLast4 = null;
                let paymentMethodType = null;

                if (paymentIntent.charges && paymentIntent.charges.data[0]) {
                  const charge = paymentIntent.charges.data[0];
                  if (charge.payment_method_details) {
                    paymentMethodType = charge.payment_method_details.type;
                    if (charge.payment_method_details.card) {
                      cardBrand = charge.payment_method_details.card.brand;
                      cardLast4 = charge.payment_method_details.card.last4;
                    }
                  }
                }

                const updatedOrder = await Order.findByIdAndUpdate(
                  orderId,
                  {
                    paymentStatus: "paid",
                    isPaid: true,
                    paidAt: new Date(),
                    paymentMethod: "stripe",
                    paymentIntentId: paymentIntent.id,
                    payment_info: {
                      gateway: "stripe",
                      stripe: {
                        paymentIntentId: paymentIntent.id,
                        paymentMethodType: paymentMethodType,
                        cardBrand: cardBrand,
                        cardLast4: cardLast4,
                        receiptUrl: paymentIntent.charges?.data[0]?.receipt_url,
                        chargeId: paymentIntent.charges?.data[0]?.id,
                      },
                      paidAmount: paymentIntent.amount / 100,
                      currency: paymentIntent.currency.toUpperCase(),
                      paidAt: new Date(),
                    },
                  },
                  { new: true },
                );

                if (updatedOrder) {
                } else {
                }
              } catch (error: any) {
                console.error("❌ Failed to update order via webhook:", error);
              }
            }
            break;

          case "payment_intent.payment_failed":
            break;

          case "payment_intent.created":
            break;

          default:
        }
      }
    }

    // Send success response
    res.json({ received: true });
  },
);
