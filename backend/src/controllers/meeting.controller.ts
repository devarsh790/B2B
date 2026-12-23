import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { HTTPSTATUS } from "../config/http.config";
import {
  createMeetingSchema,
  respondInvitationSchema,
  sendInvitationsSchema,
  updateMeetingSchema,
} from "../validation/super-admin.validation";
import {
  cancelMeetingService,
  createMeetingService,
  deleteMeetingService,
  getInvitationsService,
  getMeetingByIdService,
  getMeetingsService,
  respondToInvitationService,
  sendInvitationReminderService,
  sendMeetingInvitationsService,
  updateMeetingService,
} from "../services/meeting.service";

export const createMeetingController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = createMeetingSchema.parse(req.body);
    const data = await createMeetingService(
      req.user?._id,
      req.user?.email || "",
      body
    );
    return res.status(HTTPSTATUS.CREATED).json({
      message: "Meeting created successfully",
      ...data,
    });
  }
);

export const getMeetingsController = asyncHandler(
  async (req: Request, res: Response) => {
    const { status, timeframe, workspaceId } = req.query as Record<
      string,
      string
    >;
    const data = await getMeetingsService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      { status, timeframe, workspaceId }
    );
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const getMeetingByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getMeetingByIdService(req.params.id);
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const updateMeetingController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = updateMeetingSchema.parse(req.body);
    const data = await updateMeetingService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      req.params.id,
      body
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "Meeting updated successfully",
      ...data,
    });
  }
);

export const cancelMeetingController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await cancelMeetingService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      req.params.id
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "Meeting cancelled successfully",
      ...data,
    });
  }
);

export const deleteMeetingController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await deleteMeetingService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      req.params.id
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "Meeting deleted successfully",
      ...data,
    });
  }
);

export const getInvitationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const status = req.query.status as string | undefined;
    const data = await getInvitationsService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      { status }
    );
    return res.status(HTTPSTATUS.OK).json(data);
  }
);

export const sendMeetingInvitationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const { emails } = sendInvitationsSchema.parse(req.body);
    const data = await sendMeetingInvitationsService(
      req.user?._id,
      req.user?.email || "",
      req.params.id,
      emails
    );
    return res.status(HTTPSTATUS.OK).json({
      message: `Sent ${data.addedCount} invitation(s)`,
      ...data,
    });
  }
);

export const sendInvitationReminderController = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await sendInvitationReminderService(
      req.user?._id,
      req.user?.email || "",
      req.params.id
    );
    return res.status(HTTPSTATUS.OK).json({
      message: "Reminder sent successfully",
      ...data,
    });
  }
);

export const respondToInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const { status } = respondInvitationSchema.parse(req.body);
    const data = await respondToInvitationService(
      req.user?._id,
      req.user?.email || "",
      (req.user as any)?.systemRole || "USER",
      req.params.id,
      status
    );
    return res.status(HTTPSTATUS.OK).json({
      message: `Invitation ${status.toLowerCase()}`,
      ...data,
    });
  }
);
