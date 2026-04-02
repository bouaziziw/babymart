import mongoose, { Document } from "mongoose";

export interface IProductType extends Document {
  name: string;
  type: string;
  description: string;
  bannerImages: string[];
  isActive: boolean;
  displayOrder: number;
  icon: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

const productTypeSchema = new mongoose.Schema<IProductType>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      required: true,
      unique: true,
    },
    description: {
      type: String,
      default: "",
    },
    bannerImages: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    icon: {
      type: String,
      default: "",
    },
    color: {
      type: String,
      default: "#6B7280", // Default gray color
    },
  },
  {
    timestamps: true,
  },
);

const ProductType = mongoose.model<IProductType>(
  "ProductType",
  productTypeSchema,
);

export default ProductType;
