import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import {
  createUserSchema,
  googleIntegrationSchema,
  systemSettingsSchema,
  toggleGoogleSchema,
  updateUserSchema,
} from "../validation/super-admin.validation";
import {
  createUserByAdminService,
  deleteUserByAdminService,
  getActivityLogsService,
  getAllAdminsService,
  getAllCompaniesService,
  getAllUsersService,
  getSuperAdminOverviewService,
  getSystemSettingsService,
  updateSystemSettingsService,
  updateUserByAdminService,
} from "../services/super-admin.service";
import {
  getGoogleIntegrationAdminView,
  testGoogleIntegrationConfig,
  toggleGoogleIntegration,
  updateGoogleIntegrationSettings,
} from "../services/google.service";

export const getSuperAdminOverviewController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getSuperAdminOverviewService();
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const getAllUsersController = asyncHandler(
  async (req: Request, res: Response) => {
    const { search, systemRole, isActive } = req.query as Record<
      string,
      string
    >;
    const data = await getAllUsersService({ search, systemRole, isActive });
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const createUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = createUserSchema.parse(req.body);
    const data = await createUserByAdminService(
      req.user?._id,
      req.user?.email || "",
      body
    );
    return res.status(HTTPSTATUS.CREATED).json({
      message: "User created successfully",
      ...data,
    });
  }
);

export const updateUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = updateUserSchema.parse(req.body);
    const data = await updateUserByAdminService(
      req.user?._id,
      req.user?.email || "",
      req.params.id,
      body
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "User updated successfully",
      ...data,
    });
  }
);

export const deleteUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await deleteUserByAdminService(
      req.user?._id,
      req.user?.email || "",
      req.params.id
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "User deleted successfully",
      ...data,
    });
  }
);

export const getAllAdminsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getAllAdminsService();
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const getAllCompaniesController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getAllCompaniesService();
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const getGoogleIntegrationSettingsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const settings = await getGoogleIntegrationAdminView();
    return res.status(HTTPSTATUS.OK).json({ settings });
  }
);

export const updateGoogleIntegrationSettingsController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = googleIntegrationSchema.parse(req.body);
    const settings = await updateGoogleIntegrationSettings(
      req.user?._id,
      req.user?.email || "",
      body
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "Google OAuth settings saved securely",
      settings,
    });
  }
);

export const toggleGoogleIntegrationController = asyncHandler(
  async (req: Request, res: Response) => {
    const { isEnabled } = toggleGoogleSchema.parse(req.body);
    const settings = await toggleGoogleIntegration(
      req.user?._id,
      req.user?.email || "",
      isEnabled
    );
    return res.status(HTTPSTATUS.OK).json({
      message: isEnabled
        ? "Google integration enabled"
        : "Google integration disabled (internal mode active)",
      settings,
    });
  }
);

export const testGoogleIntegrationController = asyncHandler(
  async (_req: Request, res: Response) => {
    const result = await testGoogleIntegrationConfig();
    return res.status(HTTPSTATUS.OK).json(result);
  }
);

export const getSystemSettingsController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getSystemSettingsService();
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const updateSystemSettingsController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = systemSettingsSchema.parse(req.body);
    const data = await updateSystemSettingsService(
      req.user?._id,
      req.user?.email || "",
      body
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "System settings updated successfully",
      ...data,
    });
  }
);

export const getActivityLogsController = asyncHandler(
  async (req: Request, res: Response) => {
    const action = req.query.action as string | undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 100;
    const data = await getActivityLogsService({ action, limit });
    return res.status(HTTPSTATUS.OK).json(data);
  }
);
