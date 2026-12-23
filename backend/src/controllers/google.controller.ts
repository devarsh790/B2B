import crypto from "crypto";
import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import { config } from "../config/app.config";
import {
  buildGoogleAccountConnectUrl,
  disconnectGoogleAccount,
  exchangeGoogleAccountCode,
  getGoogleAccountStatus,
  getGoogleIntegrationPublicStatus,
} from "../services/google.service";

export const getGooglePublicStatusController = asyncHandler(
  async (_req: Request, res: Response) => {
    const status = await getGoogleIntegrationPublicStatus();
    return res.status(HTTPSTATUS.OK).json(status);
  }
);

export const getGoogleAccountStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const status = await getGoogleAccountStatus(req.user?._id);
    return res.status(HTTPSTATUS.OK).json(status);
  }
);

export const startGoogleAccountConnectController = asyncHandler(
  async (req: Request, res: Response) => {
    const state = crypto.randomBytes(16).toString("hex");
    if (req.session) {
      (req.session as any).googleConnectState = state;
      (req.session as any).googleConnectReturnTo =
        (req.query.returnTo as string) || "/super-admin/google-integration";
    }
    const url = await buildGoogleAccountConnectUrl(state);
    return res.status(HTTPSTATUS.OK).json({ url });
  }
);

export const googleAccountConnectCallbackController = asyncHandler(
  async (req: Request, res: Response) => {
    const { code, state, error } = req.query as Record<string, string>;
    const returnTo =
      (req.session as any)?.googleConnectReturnTo ||
      "/super-admin/google-integration";
    const expectedState = (req.session as any)?.googleConnectState;

    if (error) {
      return res.redirect(
        `${config.FRONTEND_ORIGIN}${returnTo}?googleConnect=error&reason=${encodeURIComponent(error)}`
      );
    }

    if (!code || !state || state !== expectedState || !req.user?._id) {
      return res.redirect(
        `${config.FRONTEND_ORIGIN}${returnTo}?googleConnect=error&reason=invalid_state`
      );
    }

    try {
      await exchangeGoogleAccountCode(req.user._id, code);
      return res.redirect(
        `${config.FRONTEND_ORIGIN}${returnTo}?googleConnect=success`
      );
    } catch (err: any) {
      return res.redirect(
        `${config.FRONTEND_ORIGIN}${returnTo}?googleConnect=error&reason=${encodeURIComponent(err?.message || "exchange_failed")}`
      );
    }
  }
);

export const disconnectGoogleAccountController = asyncHandler(
  async (req: Request, res: Response) => {
    await disconnectGoogleAccount(req.user?._id);
    return res.status(HTTPSTATUS.OK).json({
      message: "Google account disconnected successfully",
    });
  }
);
