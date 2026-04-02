import { Request } from "express";
import { IUser } from "../models/userModel.js";

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
    }
  }
}

export interface AuthRequest extends Request {
  user?: IUser;
}
