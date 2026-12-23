import { Router } from "express";
import isAuthenticated from "../middlewares/isAuthenticated.middleware";
import {
  disconnectGoogleAccountController,
  getGoogleAccountStatusController,
  getGooglePublicStatusController,
  googleAccountConnectCallbackController,
  startGoogleAccountConnectController,
} from "../controllers/google.controller";

const googleRoutes = Router();

googleRoutes.get("/public-status", getGooglePublicStatusController);
googleRoutes.get("/status", isAuthenticated, getGoogleAccountStatusController);
googleRoutes.get("/connect", isAuthenticated, startGoogleAccountConnectController);
googleRoutes.get("/connect/callback", isAuthenticated, googleAccountConnectCallbackController);
googleRoutes.post("/disconnect", isAuthenticated, disconnectGoogleAccountController);

export default googleRoutes;
