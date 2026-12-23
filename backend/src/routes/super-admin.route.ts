import { Router } from "express";
import {
  createUserController,
  deleteUserController,
  getActivityLogsController,
  getAllAdminsController,
  getAllCompaniesController,
  getAllUsersController,
  getGoogleIntegrationSettingsController,
  getSuperAdminOverviewController,
  getSystemSettingsController,
  testGoogleIntegrationController,
  toggleGoogleIntegrationController,
  updateGoogleIntegrationSettingsController,
  updateSystemSettingsController,
  updateUserController,
} from "../controllers/super-admin.controller";

const superAdminRoutes = Router();

superAdminRoutes.get("/overview", getSuperAdminOverviewController);

superAdminRoutes.get("/users", getAllUsersController);
superAdminRoutes.post("/users", createUserController);
superAdminRoutes.put("/users/:id", updateUserController);
superAdminRoutes.delete("/users/:id", deleteUserController);

superAdminRoutes.get("/admins", getAllAdminsController);
superAdminRoutes.get("/companies", getAllCompaniesController);

superAdminRoutes.get("/google-integration", getGoogleIntegrationSettingsController);
superAdminRoutes.put("/google-integration", updateGoogleIntegrationSettingsController);
superAdminRoutes.patch("/google-integration/toggle", toggleGoogleIntegrationController);
superAdminRoutes.post("/google-integration/test", testGoogleIntegrationController);

superAdminRoutes.get("/settings", getSystemSettingsController);
superAdminRoutes.put("/settings", updateSystemSettingsController);

superAdminRoutes.get("/activity-logs", getActivityLogsController);

export default superAdminRoutes;
