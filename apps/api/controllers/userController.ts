import { Request, Response } from "express";
import asyncHandler from "express-async-handler";
import User from "../models/userModel.js";
import Cart from "../models/cartModel.js";
import Order from "../models/orderModel.js";
import uploadService from "../config/uploadService.js";
import { AuthRequest } from "../types/express.js";

// @desc    Get all users
// @route   GET /api/users
// @access  Private/Admin
const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const {
    page = 1,
    perPage = 20,
    sortOrder = "desc",
    role,
    employee_role,
    search,
  } = req.query as any;

  // Convert to numbers
  const pageNum = parseInt(page as any);
  let limitNum = parseInt(perPage as any);

  // Handle "all" case - if perPage is very large, get all records
  const isGetAll = limitNum > 1000;
  const skip = isGetAll ? 0 : (pageNum - 1) * limitNum;

  // Build filter object
  let filter = {};

  // Filter by role if specified
  if (role && role !== "all") {
    (filter as any).role = role;
  }

  // Filter by employee_role if specified
  if (employee_role && employee_role !== "all") {
    (filter as any).employee_role = employee_role;
  }

  // Add search functionality
  if (search) {
    (filter as any).$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  try {
    // Get total count for pagination
    const total = await User.countDocuments(filter);

    // Calculate total pages
    const totalPages = isGetAll ? 1 : Math.ceil(total / limitNum);

    // Get users with pagination
    let query = User.find(filter)
      .select("-password")
      .sort({ createdAt: sortOrder === "asc" ? 1 : -1 });

    if (!isGetAll) {
      query = query.skip(skip).limit(limitNum);
    }

    const users = await query;

    res.json({
      users,
      total,
      totalPages,
      currentPage: isGetAll ? 1 : pageNum,
      perPage: isGetAll ? total : limitNum,
      hasNextPage: isGetAll ? false : pageNum < totalPages,
      hasPrevPage: isGetAll ? false : pageNum > 1,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500);
    throw new Error("Failed to fetch users");
  }
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private
const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.params.id).select("-password");

  if (user) {
    res.json(user);
  } else {
    res.status(404);
    throw new Error("User not found");
  }
});

// @desc    Get user password (dev mode only)
// @route   GET /api/users/:id/password
// @access  Private/Admin (Dev mode only)
const getUserPassword = asyncHandler(async (req: Request, res: Response) => {
  // Only allow in development mode
  if (process.env.NODE_ENV !== "development") {
    res.status(403);
    throw new Error("Password viewing is only available in development mode");
  }

  const user = await User.findById(req.params.id).select("+dev_password");

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Decode the dev password if it exists
  let plainPassword: string | null = null;
  if (user.dev_password) {
    try {
      plainPassword = Buffer.from(user.dev_password, "base64").toString(
        "utf-8",
      );
    } catch (error) {
      console.error("Error decoding password:", error);
    }
  }

  res.json({
    userId: user._id,
    email: user.email,
    name: user.name,
    hashedPassword: user.password,
    plainPassword: plainPassword,
    available: !!plainPassword,
    message: plainPassword
      ? "Password retrieved successfully (Development Mode Only)"
      : "Password not available. This might be an old user created before dev mode was enabled.",
    warning:
      "⚠️ This endpoint only works in development mode. Never use in production!",
    tip: "To reset a user's password, use the update endpoint with a new password",
  });
});

// @desc    Create a user
// @route   POST /api/users
// @access  Private/Admin
const createUser = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, role, employee_role, addresses } = req.body;

  const userExists = await User.findOne({ email });

  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    employee_role: role === "employee" ? employee_role : null,
    addresses: addresses || [],
  });

  if (user) {
    // Initialize empty cart
    await Cart.create({ userId: user._id, items: [] });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      employee_role: user.employee_role,
      addresses: user.addresses,
    });
  } else {
    res.status(400);
    throw new Error("Invalid user data");
  }
});

// @desc    Update user
// @route   PUT /api/users/:id
// @access  Private
const updateUser = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.params.id);

  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Allow updates by the user themselves or admins
  if (
    user._id.toString() !== (req.user as any)._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403);
    throw new Error("Not authorized to update this user");
  }

  // If password is being updated, verify old password (unless admin is bypassing in dev)
  if (req.body.password) {
    // Check if old password verification is required
    if (req.body.oldPassword) {
      // Verify the old password
      const isMatch = await user.matchPassword(req.body.oldPassword);
      if (!isMatch) {
        res.status(401);
        throw new Error("Current password is incorrect");
      }
    }
    // If no oldPassword provided, only admin can update password directly
    else if (req.user.role !== "admin") {
      res.status(400);
      throw new Error("Current password is required to update password");
    }

    user.password = req.body.password;
  }

  user.name = req.body.name || user.name;
  if (req.body.role) {
    user.role = req.body.role;
    // If role is changing to employee, ensure employee_role is provided
    if (req.body.role === "employee") {
      user.employee_role = req.body.employee_role;
    } else {
      // If role is not employee, clear employee_role
      user.employee_role = null;
    }
  }
  // Update employee_role if provided (for employees)
  if (req.body.role === "employee" && req.body.employee_role) {
    user.employee_role = req.body.employee_role;
  }
  user.addresses = req.body.addresses || user.addresses;

  if (req.body.avatar && req.body.avatar !== user.avatar) {
    // Replace avatar using upload service
    const result = await uploadService.replaceImage(
      req.body.avatar,
      user.avatar,
      {
        folder: "avatars",
        originalName: `avatar_${user.email
          .replace("@", "_")
          .replace(".", "_")}.jpg`,
      },
    );
    user.avatar = result.url;
  }

  const updatedUser = await user.save();

  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: updatedUser.email,
    avatar: updatedUser.avatar,
    role: updatedUser.role,
    employee_role: updatedUser.employee_role,
    addresses: updatedUser.addresses,
  });
});

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.params.id);

  if (user) {
    // Delete associated avatar image before deleting the user
    if (user.avatar) {
      try {
        await uploadService.deleteImage(user.avatar);
      } catch (error: any) {
        console.error(`Failed to delete user avatar: ${error.message}`);
        // Continue with user deletion even if avatar deletion fails
      }
    }

    // Delete user's cart
    await Cart.deleteOne({ userId: user._id });

    // Delete user's orders (if any exist)
    await Order.deleteMany({ userId: user._id });

    // Delete the user
    await user.deleteOne();
    res.json({
      message: "User and associated data removed successfully",
      deletedAvatar: user.avatar || null,
    });
  } else {
    res.status(404);
    throw new Error("User not found");
  }
});

// @desc    Add address to user
// @route   POST /api/users/:id/addresses
// @access  Private
const addAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Only allow user to modify their own addresses or admin
  if (
    user._id.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403);
    throw new Error("Not authorized to modify this user's addresses");
  }

  const { street, city, state, country, postalCode, isDefault } = req.body;

  if (!street || !city || !state || !country || !postalCode) {
    res.status(400);
    throw new Error(
      "All address fields are required (street, city, state, country, postalCode)",
    );
  }

  // If this is set as default, make other addresses non-default
  if (isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  // If this is the first address, make it default
  if (user.addresses.length === 0) {
    user.addresses.push({
      street,
      city,
      state,
      country,
      postalCode,
      isDefault: true,
    });
  } else {
    user.addresses.push({
      street,
      city,
      state,
      country,
      postalCode,
      isDefault: isDefault || false,
    });
  }

  await user.save();

  res.json({
    success: true,
    addresses: user.addresses,
    message: "Address added successfully",
  });
});

// @desc    Update address
// @route   PUT /api/users/:id/addresses/:addressId
// @access  Private
const updateAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Only allow user to modify their own addresses or admin
  if (
    user._id.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403);
    throw new Error("Not authorized to modify this user's addresses");
  }

  const address = (user.addresses as any).id(req.params.addressId);

  if (!address) {
    res.status(404);
    throw new Error("Address not found");
  }

  const { street, city, state, country, postalCode, isDefault } = req.body;

  if (street) address.street = street;
  if (city) address.city = city;
  if (state) address.state = state;
  if (country) address.country = country;
  if (postalCode) address.postalCode = postalCode;

  // If this is set as default, make other addresses non-default
  if (isDefault) {
    user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
    address.isDefault = true;
  }

  await user.save();

  res.json({
    success: true,
    addresses: user.addresses,
    message: "Address updated successfully",
  });
});

// @desc    Delete address
// @route   DELETE /api/users/:id/addresses/:addressId
// @access  Private
const deleteAddress = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }
  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Only allow user to modify their own addresses or admin
  if (
    user._id.toString() !== req.user._id.toString() &&
    req.user.role !== "admin"
  ) {
    res.status(403);
    throw new Error("Not authorized to modify this user's addresses");
  }

  const address = (user.addresses as any).id(req.params.addressId);

  if (!address) {
    res.status(404);
    throw new Error("Address not found");
  }

  // If deleting default address, make the first remaining address default
  const wasDefault = address.isDefault;
  (user.addresses as any).pull(req.params.addressId);

  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();

  res.json({
    success: true,
    addresses: user.addresses,
    message: "Address deleted successfully",
  });
});

// @desc    Change user password
// @route   PUT /api/users/:id/password
// @access  Private
const changePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error("Not authorized");
  }
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Current password and new password are required");
  }

  if (newPassword.length < 8) {
    res.status(400);
    throw new Error("New password must be at least 8 characters long");
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  // Only allow user to change their own password
  if (user._id.toString() !== (req.user as any)._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to change this user's password");
  }

  // Check if user is OAuth user without password
  if (user.isOAuthUser && !user.hasSetPassword) {
    res.status(400);
    throw new Error(
      "OAuth users must set a password first using the set password feature",
    );
  }

  // Verify current password
  const isMatch = await user.matchPassword(currentPassword);

  if (!isMatch) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  // Update to new password
  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: "Password changed successfully",
  });
});

export {
  getUsers,
  getUserPassword,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  addAddress,
  updateAddress,
  deleteAddress,
  changePassword,
};
