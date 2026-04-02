import mongoose, { Document } from "mongoose";

export interface IBrand extends Document {
  name: string;
  image: string;
  createdAt: Date;
  updatedAt: Date;
}

const brandSchema = new mongoose.Schema<IBrand>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
    },
    image: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

const Brand = mongoose.model<IBrand>("Brand", brandSchema);

export default Brand;
