import { NextFunction, Request, Response } from "express";
import UserModel from "../models/user.model";
import { SystemRoles } from "../enums/role.enum";
import { UnauthorizedException } from "../utils/appError";

const isSuperAdmin = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user || !req.user._id) {
      throw new UnauthorizedException("Unauthorized. Please log in.");
    }

    const user = await UserModel.findById(req.user._id).select(
      "systemRole isActive email"
    );

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Account is inactive or not found.");
    }

    if (user.systemRole !== SystemRoles.SUPER_ADMIN) {
      throw new UnauthorizedException(
        "Access denied. Super Admin privileges required."
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

export default isSuperAdmin;
