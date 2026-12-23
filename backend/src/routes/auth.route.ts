import { Router, Request, Response, NextFunction } from "express";
import passport from "passport";
import { config } from "../config/app.config";
import {
  googleLoginCallback,
  loginController,
  logOutController,
  registerUserController,
} from "../controllers/auth.controller";
import { getGoogleIntegrationPublicStatus } from "../services/google.service";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";

const failedUrl = `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`;

const authRoutes = Router();

authRoutes.post("/register", registerUserController);
authRoutes.post("/login", loginController);

authRoutes.post("/logout", logOutController);

authRoutes.get(
  "/google/status",
  asyncHandler(async (_req: Request, res: Response) => {
    const status = await getGoogleIntegrationPublicStatus();
    return res.json(status);
  })
);

authRoutes.get(
  "/google",
  async (req: Request, res: Response, next: NextFunction) => {
    const status = await getGoogleIntegrationPublicStatus();
    if (!status.isEnabled) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=disabled`
      );
    }
    return passport.authenticate("google", {
      scope: ["profile", "email"],
    })(req, res, next);
  }
);

authRoutes.get(
  "/google/callback",
  async (req: Request, res: Response, next: NextFunction) => {
    const status = await getGoogleIntegrationPublicStatus();
    if (!status.isEnabled) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=disabled`
      );
    }
    return passport.authenticate("google", {
      failureRedirect: failedUrl,
    })(req, res, next);
  },
  googleLoginCallback
);

export default authRoutes;
