import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import Order from "../models/orderModel.js";
import User from "../models/userModel.js";
import CashCollection from "../models/cashCollectionModel.js";
import mongoose from "mongoose";
import { AuthRequest } from "../types/express.js";

// Helper function to add status history with proper user info
const addStatusHistory = (
  order: any,
  status: string,
  userId: any,
  userName: string,
  notes: string = "",
): void => {
  if (!order.status_history) {
    order.status_history = [];
  }
  order.status_history.push({
    status,
    changed_at: new Date(),
    changed_by: {
      id: userId,
      name: userName,
    },
    notes,
  });
};

// Helper function to update status_updates object
const updateStatusTracking = (
  order: any,
  action: string,
  userId: any,
  userName: string,
): void => {
  if (!order.status_updates) {
    order.status_updates = {};
  }

  order.status_updates[action] = {
    by: {
      id: userId,
      name: userName,
    },
    at: new Date(),
  };
};

// @desc    Get orders for call center (pending orders needing address confirmation)
// @route   GET /api/orders/workflow/call-center/queue
// @access  Private/Call Center
const getCallCenterQueue = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20 } = req.query as any;
  const skip = (parseInt(page as any) - 1) * parseInt(limit as any);

  const orders = await Order.find({
    status: "pending",
    paymentStatus: { $in: ["paid", "pending"] }, // Include COD pending orders
  })
    .populate("userId", "name email phone")
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(parseInt(limit as any));

  const total = await Order.countDocuments({
    status: "pending",
    paymentStatus: { $in: ["paid", "pending"] },
  });

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: parseInt(page as any),
        limit: parseInt(limit as any),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
        hasNextPage:
          parseInt(page as string) <
          Math.ceil(total / parseInt(limit as string)),
        hasPrevPage: parseInt(page as string) > 1,
      },
    },
  });
});

// @desc    Confirm order address by call center
// @route   PUT /api/orders/workflow/:id/confirm-address
// @access  Private/Call Center
const confirmOrderAddress = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { shippingAddress } = req.body;

    if (!req.user) {
      res.status(401);
      throw new Error("Not authorized");
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    // Allow confirming address for pending and address_confirmed orders
    // This allows call center to update address even after initial confirmation
    if (order.status !== "pending" && order.status !== "address_confirmed") {
      res.status(400);
      throw new Error(
        "Cannot confirm address for orders that have already been confirmed for packing",
      );
    }

    const userName = req.user.name || req.user.email;
    order.status = "address_confirmed";

    // Update shipping address if provided
    if (shippingAddress) {
      // Merge address fields while preserving existing values
      order.shippingAddress = {
        street: shippingAddress.street || order.shippingAddress?.street || "",
        city: shippingAddress.city || order.shippingAddress?.city || "",
        state: shippingAddress.state || order.shippingAddress?.state || "",
        country:
          shippingAddress.country || order.shippingAddress?.country || "",
        postalCode:
          shippingAddress.postalCode ||
          shippingAddress.zipCode ||
          order.shippingAddress?.postalCode ||
          "",
      };
    }

    // Initialize status_updates if it doesn't exist (for old orders)
    if (!order.status_updates) {
      order.status_updates = {};
    }

    // Update status_updates object
    updateStatusTracking(order, "address_confirmed", req.user._id, userName);

    // Mark status_updates as modified for Mongoose to save nested objects
    order.markModified("status_updates");

    // Add to status history
    addStatusHistory(order, "address_confirmed", req.user._id, userName);

    await order.save({ validateBeforeSave: true });

    res.json({
      success: true,
      message: "Order address confirmed successfully",
      data: order,
    });
  },
);

// @desc    Mark order as confirmed (ready for packing)
// @route   PUT /api/orders/workflow/:id/confirm-order
// @access  Private/Call Center/Admin
const confirmOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (!["pending", "address_confirmed"].includes(order.status)) {
    res.status(400);
    throw new Error("Order cannot be confirmed at this stage");
  }

  const userName = req.user.name || req.user.email;

  // Initialize status_updates if it doesn't exist (for old orders)
  if (!order.status_updates) {
    order.status_updates = {};
  }

  // If address wasn't confirmed yet, mark it as confirmed now
  if (order.status === "pending") {
    updateStatusTracking(order, "address_confirmed", req.user._id, userName);
  }

  order.status = "confirmed";

  // Update status_updates object for order confirmation
  updateStatusTracking(order, "order_confirmed", req.user._id, userName);

  // Mark status_updates as modified for Mongoose to save nested objects
  order.markModified("status_updates");

  // Add to status history
  addStatusHistory(order, "confirmed", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Order confirmed successfully",
    data: order,
  });
});

// @desc    Get orders for packer (confirmed orders ready to be packed)
// @route   GET /api/orders/workflow/packer/queue
// @access  Private/Packer
const getPackerQueue = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20 } = req.query as any;
  const skip = (parseInt(page as any) - 1) * parseInt(limit as any);

  const orders = await Order.find({
    status: { $in: ["address_confirmed", "confirmed", "processing"] },
  })
    .populate("userId", "name email")
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(parseInt(limit as any));

  const total = await Order.countDocuments({
    status: { $in: ["address_confirmed", "confirmed", "processing"] },
  });

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
        hasNextPage:
          parseInt(page as string) <
          Math.ceil(total / parseInt(limit as string)),
        hasPrevPage: parseInt(page as string) > 1,
      },
    },
  });
});

// @desc    Assign order to packer
// @route   PUT /api/orders/:id/assign-packer
// @access  Private/Incharge
const assignPacker = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { packerId } = req.body;

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  // Validate packer
  const packer = await User.findById(packerId);
  if (
    !packer ||
    packer.role !== "employee" ||
    packer.employee_role !== "packer"
  ) {
    res.status(400);
    throw new Error("Invalid packer selected");
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (
    !["address_confirmed", "confirmed", "processing"].includes(order.status)
  ) {
    res.status(400);
    throw new Error("Order is not ready for packing assignment");
  }

  order.assignedPacker = packerId;
  order.status = "processing";

  const userName = req.user.name || req.user.email;
  addStatusHistory(order, "processing", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Packer assigned successfully",
    data: order,
  });
});

// @desc    Mark order as packed
// @route   PUT /api/orders/:id/pack
// @access  Private/Packer
const packOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // Check if user is assigned packer or admin
  // Allow packer role to pack confirmed orders without assignment
  if (
    req.user.role !== "admin" &&
    req.user.employee_role !== "packer" &&
    (!order.assignedPacker ||
      order.assignedPacker.toString() !== req.user._id.toString())
  ) {
    res.status(403);
    throw new Error("You are not assigned to pack this order");
  }

  if (order.status !== "confirmed") {
    res.status(400);
    throw new Error("Order must be confirmed before packing");
  }

  const userName = req.user.name || req.user.email;
  order.status = "packed";

  // Initialize status_updates if it doesn't exist (for old orders)
  if (!order.status_updates) {
    order.status_updates = {};
  }

  // Update status_updates object
  updateStatusTracking(order, "packed", req.user._id, userName);

  // Mark status_updates as modified for Mongoose to save nested objects
  order.markModified("status_updates");

  // Add to status history
  addStatusHistory(order, "packed", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Order marked as packed",
    data: order,
  });
});

// @desc    Get packed orders ready for delivery assignment
// @route   GET /api/orders/delivery/queue
// @access  Private/Incharge
const getDeliveryQueue = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20 } = req.query as any;
  const skip = (parseInt(page as any) - 1) * parseInt(limit as any);

  const orders = await Order.find({
    status: "packed",
  })
    .populate("userId", "name email")
    .sort({ "status_updates.packed.at": 1 })
    .skip(skip)
    .limit(parseInt(limit as any));

  const total = await Order.countDocuments({ status: "packed" });

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
        hasNextPage:
          parseInt(page as string) <
          Math.ceil(total / parseInt(limit as string)),
        hasPrevPage: parseInt(page as string) > 1,
      },
    },
  });
});

// @desc    Assign order to deliveryman
// @route   PUT /api/orders/:id/assign-deliveryman
// @access  Private/Incharge
const assignDeliveryman = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { deliverymanId } = req.body;

    if (!req.user) {
      res.status(401);
      throw new Error("Not authorized");
    }

    // Allow clearing assignment (empty deliverymanId)
    if (deliverymanId) {
      // Validate deliveryman
      const deliveryman = await User.findById(deliverymanId);
      if (
        !deliveryman ||
        deliveryman.role !== "employee" ||
        deliveryman.employee_role !== "deliveryman"
      ) {
        res.status(400);
        throw new Error("Invalid deliveryman selected");
      }
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (order.status !== "packed") {
      res.status(400);
      throw new Error("Order must be packed before delivery assignment");
    }

    const userName = req.user.name || req.user.email;
    order.assignedDeliveryman = deliverymanId || null;
    // Keep status as "packed" - deliveryman will change to "delivering"

    // Add to status history for assignment
    const notes = deliverymanId
      ? "Deliveryman assigned"
      : "Deliveryman assignment cleared";
    addStatusHistory(order, "packed", req.user._id, userName, notes);

    await order.save();

    // Populate assignedDeliveryman before returning (only if assigned)
    if (deliverymanId) {
      await order.populate("assignedDeliveryman", "name email");
    }

    res.json({
      success: true,
      message: deliverymanId
        ? "Deliveryman assigned successfully"
        : "Deliveryman assignment cleared",
      data: order,
    });
  },
);

// @desc    Get orders assigned to deliveryman
// @route   GET /api/orders/my-deliveries
// @access  Private/Deliveryman
const getMyDeliveries = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const { status } = req.query;

    if (!req.user) {
      res.status(401);
      throw new Error("Not authorized");
    }

    let filter: { assignedDeliveryman: any; status?: any } = {
      assignedDeliveryman: req.user._id,
    };

    if (status) {
      filter.status = status;
    } else {
      // Default to active deliveries
      filter.status = { $in: ["packed", "delivering"] };
    }

    const orders = await Order.find(filter as any)
      .populate("userId", "name email")
      .sort({ "status_updates.packed.at": 1 } as any);

    res.json({
      success: true,
      data: orders,
    });
  },
);

// @desc    Start delivery (mark as delivering)
// @route   PUT /api/orders/:id/start-delivery
// @access  Private/Deliveryman
const startDelivery = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // Check if user is assigned deliveryman
  if (
    !order.assignedDeliveryman ||
    order.assignedDeliveryman.toString() !== req.user._id.toString()
  ) {
    res.status(403);
    throw new Error("You are not assigned to deliver this order");
  }

  if (order.status !== "packed") {
    res.status(400);
    throw new Error("Order must be packed to start delivery");
  }

  const userName = req.user.name || req.user.email;
  order.status = "delivering";

  // Initialize status_updates if it doesn't exist (for old orders)
  if (!order.status_updates) {
    order.status_updates = {};
  }

  // Update status_updates object
  updateStatusTracking(order, "delivering", req.user._id, userName);

  // Mark status_updates as modified for Mongoose to save nested objects
  order.markModified("status_updates");

  // Add to status history
  addStatusHistory(order, "delivering", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Delivery started",
    data: order,
  });
});

// @desc    Collect cash payment from customer (automatically updates payment status)
// @route   PUT /api/orders/workflow/:id/collect-cod
// @access  Private/Admin or Deliveryman
const collectCOD = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // Check if user is authorized to collect cash
  // Admin can always collect, or deliveryman who either:
  // 1. Is assigned to deliver this order, OR
  // 2. Changed the status to "delivering" (tracking in status_updates)
  if (req.user.role !== "admin") {
    const isAssignedDeliveryman =
      order.assignedDeliveryman &&
      order.assignedDeliveryman.toString() === req.user._id.toString();

    const isDeliveringBy =
      order.status_updates?.delivering?.by?.id?.toString() ===
      req.user._id.toString();

    if (!isAssignedDeliveryman && !isDeliveringBy) {
      res.status(403);
      throw new Error("You are not assigned to deliver this order");
    }
  }

  if (order.status !== "delivering") {
    res.status(400);
    throw new Error("Order must be in delivering status to collect payment");
  }

  if (
    order.paymentStatus === "cod_collected" ||
    order.paymentStatus === "paid"
  ) {
    res.status(400);
    throw new Error("Payment already collected for this order");
  }

  if (order.paymentStatus !== "pending") {
    res.status(400);
    throw new Error("Payment status must be pending to collect payment");
  }

  // Update payment status to paid and track collection details
  order.paymentStatus = "paid";
  order.codAmount = order.total;
  order.codCollectedAt = new Date();
  order.codCollectedBy = req.user._id;
  order.paidAt = new Date();

  const userName = req.user.name || req.user.email;
  const userRole = req.user.role === "admin" ? "Admin" : "Deliveryman";
  addStatusHistory(
    order,
    order.status,
    req.user._id,
    userName,
    `Cash payment of $${order.total} collected from customer by ${userRole} (${userName}). Pending submission to accounts.`,
  );

  await order.save();

  // Create a cash collection record for deliveryman tracking
  // Only create for deliverymen, not for admins
  if (req.user.role !== "admin") {
    await CashCollection.create({
      orderId: order._id,
      amount: order.total,
      collectedBy: req.user._id,
      collectedAt: new Date(),
      status: "collected",
    });
  }

  res.json({
    success: true,
    message: "Cash payment collected successfully",
    data: order,
  });
});

// @desc    Backfill CashCollection records for existing orders
// @route   PUT /api/orders/workflow/backfill-cash-collections
// @access  Private/Admin
const backfillCashCollections = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401);
      throw new Error("Not authorized");
    }
    // Find all orders that have codCollectedBy but no CashCollection record
    const ordersWithCash = await Order.find({
      codCollectedBy: { $exists: true },
      codCollectedAt: { $exists: true },
    }).select("_id total codCollectedBy codCollectedAt paymentStatus status");

    let created = 0;
    let skipped = 0;

    for (const order of ordersWithCash) {
      // Check if CashCollection already exists
      const existing = await CashCollection.findOne({ orderId: order._id });

      if (existing) {
        skipped++;
        continue;
      }

      // Determine status based on order status
      let collectionStatus = "collected";
      if (order.status === "completed") {
        collectionStatus = "confirmed";
      } else if (order.status === "delivered") {
        collectionStatus = "submitted";
      }

      // Create CashCollection record
      await CashCollection.create({
        orderId: order._id,
        amount: order.total,
        collectedBy: (order as any).codCollectedBy,
        collectedAt: (order as any).codCollectedAt,
        status: collectionStatus,
        // If completed, mark as confirmed (assume it was handled before the system)
        ...(collectionStatus === "confirmed" && {
          confirmedByAccounts: (order as any).codCollectedBy,
          confirmedAt: (order as any).codCollectedAt,
        }),
      });

      created++;
    }

    res.json({
      success: true,
      message: `Backfill complete: ${created} records created, ${skipped} skipped`,
      data: {
        created,
        skipped,
        total: ordersWithCash.length,
      },
    });
  },
);

// @desc    Mark order as delivered
// @route   PUT /api/orders/:id/deliver
// @access  Private/Deliveryman
const deliverOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // Check if user is authorized to deliver
  // Deliveryman who either:
  // 1. Is assigned to deliver this order, OR
  // 2. Changed the status to "delivering" (tracking in status_updates)
  const isAssignedDeliveryman =
    order.assignedDeliveryman &&
    order.assignedDeliveryman.toString() === req.user._id.toString();

  const isDeliveringBy =
    order.status_updates?.delivering?.by?.id?.toString() ===
    req.user._id.toString();

  if (!isAssignedDeliveryman && !isDeliveringBy) {
    res.status(403);
    throw new Error("You are not assigned to deliver this order");
  }

  if (order.status !== "delivering") {
    res.status(400);
    throw new Error("Order must be in delivering status to mark as delivered");
  }

  // Payment must be collected first (for any payment method)
  if (order.paymentStatus === "pending") {
    res.status(400);
    throw new Error("Payment must be collected before marking as delivered");
  }

  const userName = req.user.name || req.user.email;
  order.status = "delivered";

  // Initialize status_updates if it doesn't exist (for old orders)
  if (!order.status_updates) {
    order.status_updates = {};
  }

  // Update status_updates object
  updateStatusTracking(order, "delivered", req.user._id, userName);

  // Mark status_updates as modified for Mongoose to save nested objects
  order.markModified("status_updates");

  // Add to status history
  addStatusHistory(order, "delivered", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Order marked as delivered",
    data: order,
  });
});

// @desc    Return COD to accounts
// @route   PUT /api/orders/:id/return-cod
// @access  Private/Deliveryman
const returnCOD = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { accountsUserId } = req.body;

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  // Validate accounts user
  const accountsUser = await User.findById(accountsUserId);
  if (
    !accountsUser ||
    accountsUser.role !== "employee" ||
    accountsUser.employee_role !== "accounts"
  ) {
    res.status(400);
    throw new Error("Invalid accounts user selected");
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  // Check if user is assigned deliveryman
  if (
    !order.assignedDeliveryman ||
    order.assignedDeliveryman.toString() !== req.user._id.toString()
  ) {
    res.status(403);
    throw new Error("You are not assigned to this order");
  }

  if (
    order.paymentMethod !== "cod" ||
    order.paymentStatus !== "cod_collected"
  ) {
    res.status(400);
    throw new Error("No COD to return for this order");
  }

  if (order.codReturnedAt) {
    res.status(400);
    throw new Error("COD already returned for this order");
  }

  (order as any).codReturnedAt = new Date();
  (order as any).codReturnedTo = accountsUserId;

  const userName = req.user.name || req.user.email;
  addStatusHistory(order, order.status, req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "COD returned to accounts",
    data: order,
  });
});

// @desc    Complete order (final step by accounts)
// @route   PUT /api/orders/:id/complete
// @access  Private/Accounts
const completeOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  if (order.status !== "delivered") {
    res.status(400);
    throw new Error("Order must be delivered before completion");
  }

  // For COD orders, ensure COD is returned
  if (order.paymentMethod === "cod" && !order.codReturnedAt) {
    res.status(400);
    throw new Error("COD must be returned before completing the order");
  }

  const userName = req.user.name || req.user.email;
  order.status = "completed";
  order.paymentStatus = "paid"; // Mark as paid regardless of payment method

  // Initialize status_updates if it doesn't exist (for old orders)
  if (!order.status_updates) {
    order.status_updates = {};
  }

  // Update status_updates object
  updateStatusTracking(order, "completed", req.user._id, userName);

  // Mark status_updates as modified for Mongoose to save nested objects
  order.markModified("status_updates");

  // Add to status history
  addStatusHistory(order, "completed", req.user._id, userName);

  await order.save();

  res.json({
    success: true,
    message: "Order completed successfully",
    data: order,
  });
});

// @desc    Get orders pending COD return
// @route   GET /api/orders/accounts/cod-pending
// @access  Private/Accounts
const getCODPendingOrders = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const orders = await Order.find({
      paymentMethod: "cod",
      paymentStatus: "cod_collected",
      codReturnedAt: { $exists: false },
    })
      .populate("assignedDeliveryman", "name")
      .populate("userId", "name email")
      .sort({ codCollectedAt: 1 });

    res.json({
      success: true,
      data: orders,
    });
  },
);

// @desc    Get delivered orders ready for completion
// @route   GET /api/orders/accounts/completion-queue
// @access  Private/Accounts
const getCompletionQueue = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20 } = req.query as any;
  const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

  const orders = await Order.find({
    status: "delivered",
  })
    .populate("userId", "name email")
    .populate("assignedDeliveryman", "name")
    .sort({ "status_updates.delivered.at": 1 })
    .skip(skip)
    .limit(parseInt(limit as any));

  const total = await Order.countDocuments({ status: "delivered" });

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
        hasNextPage:
          parseInt(page as string) <
          Math.ceil(total / parseInt(limit as string)),
        hasPrevPage: parseInt(page as string) > 1,
      },
    },
  });
});

// @desc    Get workflow statistics
// @route   GET /api/orders/workflow/stats
// @access  Private/Employee
const getWorkflowStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const stats = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalValue: { $sum: "$total" },
        },
      },
    ]);

    const codStats = await Order.aggregate([
      {
        $match: { paymentMethod: "cod" },
      },
      {
        $group: {
          _id: "$paymentStatus",
          count: { $sum: 1 },
          totalAmount: { $sum: "$codAmount" },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        orderStats: stats,
        codStats,
      },
    });
  },
);

export {
  getCallCenterQueue,
  confirmOrderAddress,
  confirmOrder,
  getPackerQueue,
  assignPacker,
  packOrder,
  getDeliveryQueue,
  assignDeliveryman,
  getMyDeliveries,
  startDelivery,
  collectCOD,
  deliverOrder,
  returnCOD,
  completeOrder,
  getCODPendingOrders,
  getCompletionQueue,
  getWorkflowStats,
};
