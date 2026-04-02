import asyncHandler from "express-async-handler";
import { Request, Response } from "express";
import Supplier from "../models/supplierModel.js";
import { AuthRequest } from "../types/express.js";

// @desc    Get all suppliers
// @route   GET /api/suppliers
// @access  Private/Admin
export const getSuppliers = asyncHandler(
  async (req: Request, res: Response) => {
    const {
      page = "1",
      perPage = "50",
      search = "",
      isActive,
    } = req.query as any;

    const pageNum = parseInt(page);
    const perPageNum = parseInt(perPage);

    const filter: any = {};

    if (search && (search as string).trim()) {
      filter.$or = [
        { name: { $regex: (search as string).trim(), $options: "i" } },
        { email: { $regex: (search as string).trim(), $options: "i" } },
        { contact: { $regex: (search as string).trim(), $options: "i" } },
      ];
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    const skip = (pageNum - 1) * perPageNum;

    const suppliers = await Supplier.find(filter)
      .sort({ name: 1 } as any)
      .skip(skip)
      .limit(perPageNum);

    const total = await Supplier.countDocuments(filter);
    const totalPages = Math.ceil(total / perPageNum);

    res.json({
      success: true,
      suppliers,
      pagination: {
        total,
        totalPages,
        currentPage: pageNum,
        perPage: perPageNum,
      },
    });
  },
);

// @desc    Get single supplier
// @route   GET /api/suppliers/:id
// @access  Private/Admin
export const getSupplierById = asyncHandler(
  async (req: Request, res: Response) => {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      res.status(404);
      throw new Error("Supplier not found");
    }

    res.json({
      success: true,
      supplier,
    });
  },
);

// @desc    Create supplier
// @route   POST /api/suppliers
// @access  Private/Admin
export const createSupplier = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const {
      name,
      email,
      contact,
      address,
      paymentSystem,
      paymentDetails,
      taxId,
      website,
      notes,
    } = req.body;

    if (!name || !email) {
      res.status(400);
      throw new Error("Name and email are required");
    }

    // Check if supplier with email already exists
    const existingSupplier = await Supplier.findOne({ email });
    if (existingSupplier) {
      res.status(400);
      throw new Error("Supplier with this email already exists");
    }

    const supplier = await Supplier.create({
      name,
      email,
      contact,
      address,
      paymentSystem: paymentSystem || "cash",
      paymentDetails,
      taxId,
      website,
      notes,
      createdBy: {
        id: req.user?._id || "",
        name: req.user?.name || req.user?.email || "System",
      },
    });

    res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier,
    });
  },
);

// @desc    Update supplier
// @route   PUT /api/suppliers/:id
// @access  Private/Admin
export const updateSupplier = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      res.status(404);
      throw new Error("Supplier not found");
    }

    const {
      name,
      email,
      contact,
      address,
      paymentSystem,
      paymentDetails,
      taxId,
      website,
      notes,
      isActive,
    } = req.body;

    // Check if email is being changed and if it already exists
    if (email && email !== supplier.email) {
      const existingSupplier = await Supplier.findOne({ email });
      if (existingSupplier) {
        res.status(400);
        throw new Error("Supplier with this email already exists");
      }
    }

    supplier.name = name || supplier.name;
    supplier.email = email || supplier.email;
    supplier.contact = contact !== undefined ? contact : supplier.contact;
    supplier.address = address !== undefined ? address : supplier.address;
    supplier.paymentSystem = paymentSystem || supplier.paymentSystem;
    supplier.paymentDetails =
      paymentDetails !== undefined ? paymentDetails : supplier.paymentDetails;
    supplier.taxId = taxId !== undefined ? taxId : supplier.taxId;
    supplier.website = website !== undefined ? website : supplier.website;
    supplier.notes = notes !== undefined ? notes : supplier.notes;
    supplier.isActive = isActive !== undefined ? isActive : supplier.isActive;

    const updatedSupplier = await supplier.save();

    res.json({
      success: true,
      message: "Supplier updated successfully",
      supplier: updatedSupplier,
    });
  },
);

// @desc    Delete supplier
// @route   DELETE /api/suppliers/:id
// @access  Private/Admin
export const deleteSupplier = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const supplier = await Supplier.findById(req.params.id);

    if (!supplier) {
      res.status(404);
      throw new Error("Supplier not found");
    }

    await Supplier.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Supplier deleted successfully",
    });
  },
);
