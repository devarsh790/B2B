import { Router } from "express";
import {
  cancelMeetingController,
  createMeetingController,
  deleteMeetingController,
  getInvitationsController,
  getMeetingByIdController,
  getMeetingsController,
  respondToInvitationController,
  sendInvitationReminderController,
  sendMeetingInvitationsController,
  updateMeetingController,
} from "../controllers/meeting.controller";

const meetingRoutes = Router();

meetingRoutes.get("/", getMeetingsController);
meetingRoutes.post("/", createMeetingController);

meetingRoutes.get("/invitations", getInvitationsController);
meetingRoutes.post("/invitations/:id/remind", sendInvitationReminderController);
meetingRoutes.patch("/invitations/:id/respond", respondToInvitationController);

meetingRoutes.get("/:id", getMeetingByIdController);
meetingRoutes.put("/:id", updateMeetingController);
meetingRoutes.patch("/:id/cancel", cancelMeetingController);
meetingRoutes.delete("/:id", deleteMeetingController);
meetingRoutes.post("/:id/invitations", sendMeetingInvitationsController);

export default meetingRoutes;
