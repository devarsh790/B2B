import mongoose from "mongoose";
import MeetingModel, {
  MeetingParticipant,
  MeetingStatusType,
} from "../models/meeting.model";
import MeetingInvitationModel from "../models/invitation.model";
import UserModel from "../models/user.model";
import { SystemRoles } from "../enums/role.enum";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../utils/appError";
import {
  cancelGoogleCalendarEvent,
  createGoogleCalendarEvent,
  getGoogleIntegrationPublicStatus,
  updateGoogleCalendarEvent,
} from "./google.service";
import { logActivity } from "./activity-log.service";

const buildParticipants = async (
  emails: string[]
): Promise<MeetingParticipant[]> => {
  const uniqueEmails = Array.from(
    new Set(
      emails
        .map((e) => e.trim().toLowerCase())
        .filter((e) => Boolean(e) && e.includes("@"))
    )
  );

  if (uniqueEmails.length === 0) return [];

  const registeredUsers = await UserModel.find({
    email: { $in: uniqueEmails },
  })
    .select("_id name email")
    .lean();

  const userMap = new Map(registeredUsers.map((u) => [u.email, u]));

  return uniqueEmails.map((email) => {
    const matched = userMap.get(email);
    return {
      userId: matched ? (matched._id as mongoose.Types.ObjectId) : null,
      email,
      name: matched?.name || "",
      status: "PENDING",
    };
  });
};

const syncInvitationsForMeeting = async (
  meetingId: string,
  participants: MeetingParticipant[],
  invitedBy: string,
  actorEmail: string,
  meetingTitle: string
) => {
  let sentCount = 0;
  for (const p of participants) {
    const existing = await MeetingInvitationModel.findOne({
      meetingId,
      recipientEmail: p.email,
    });
    if (!existing) {
      await MeetingInvitationModel.create({
        meetingId,
        recipientEmail: p.email,
        recipientUserId: p.userId || null,
        invitedBy,
        status: "PENDING",
        sentAt: new Date(),
      });
      sentCount++;
    }
  }

  if (sentCount > 0) {
    await logActivity({
      action: "INVITATION_SENT",
      actorId: invitedBy,
      actorEmail,
      targetType: "MEETING",
      targetId: meetingId,
      description: `Sent ${sentCount} meeting invitation(s) for "${meetingTitle}".`,
    });
  }
};

export const createMeetingService = async (
  organizerId: string,
  organizerEmail: string,
  payload: {
    title: string;
    description?: string;
    date: string;
    startTime: string;
    endTime: string;
    timezone?: string;
    workspaceId?: string | null;
    participantEmails?: string[];
  }
) => {
  if (payload.startTime >= payload.endTime) {
    throw new BadRequestException("End time must be after start time.");
  }

  const duplicate = await MeetingModel.findOne({
    organizer: organizerId,
    title: payload.title.trim(),
    date: payload.date,
    startTime: payload.startTime,
    status: { $ne: "CANCELLED" },
  });

  if (duplicate) {
    throw new BadRequestException(
      "A meeting with the same title, date, and start time already exists."
    );
  }

  const participants = await buildParticipants(payload.participantEmails || []);
  const googleStatus = await getGoogleIntegrationPublicStatus();

  let mode: "GOOGLE" | "INTERNAL" = "INTERNAL";
  let meetingLink: string | null = null;
  let googleEventId: string | null = null;
  let googleSyncStatus: "SYNCED" | "NOT_SYNCED" | "FAILED" | "DISABLED" =
    "DISABLED";
  let googleSyncError: string | null = null;

  if (googleStatus.isEnabled) {
    const calendarResult = await createGoogleCalendarEvent(organizerId, {
      title: payload.title.trim(),
      description: payload.description?.trim() || "",
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      timezone: payload.timezone || "UTC",
      attendeeEmails: participants.map((p) => p.email),
    });

    if (calendarResult.synced) {
      mode = "GOOGLE";
      meetingLink = calendarResult.meetingLink;
      googleEventId = calendarResult.googleEventId;
      googleSyncStatus = "SYNCED";
    } else {
      mode = "INTERNAL";
      googleSyncStatus = "NOT_SYNCED";
      googleSyncError = calendarResult.error;
    }
  }

  const meeting = await MeetingModel.create({
    title: payload.title.trim(),
    description: payload.description?.trim() || "",
    date: payload.date,
    startTime: payload.startTime,
    endTime: payload.endTime,
    timezone: payload.timezone || "UTC",
    organizer: organizerId,
    workspaceId: payload.workspaceId || null,
    participants,
    status: "SCHEDULED",
    mode,
    meetingLink,
    googleEventId,
    googleSyncStatus,
    googleSyncError,
  });

  await syncInvitationsForMeeting(
    String(meeting._id),
    participants,
    organizerId,
    organizerEmail,
    meeting.title
  );

  await logActivity({
    action: "MEETING_CREATED",
    actorId: organizerId,
    actorEmail: organizerEmail,
    targetType: "MEETING",
    targetId: String(meeting._id),
    description: `Created ${mode.toLowerCase()} meeting "${meeting.title}" on ${meeting.date}.`,
  });

  const populated = await MeetingModel.findById(meeting._id)
    .populate("organizer", "name email")
    .populate("workspaceId", "name")
    .lean();

  return { meeting: populated };
};

export const getMeetingsService = async (
  userId: string,
  userEmail: string,
  systemRole: string,
  filters: {
    status?: string;
    timeframe?: string;
    workspaceId?: string;
  }
) => {
  const query: Record<string, any> = {};

  if (systemRole !== SystemRoles.SUPER_ADMIN) {
    query.$or = [
      { organizer: userId },
      { "participants.userId": userId },
      { "participants.email": userEmail.toLowerCase() },
    ];
  }

  if (filters.workspaceId) {
    query.workspaceId = filters.workspaceId;
  }

  const today = new Date().toISOString().slice(0, 10);

  if (filters.status && filters.status !== "ALL") {
    query.status = filters.status;
  } else if (filters.timeframe === "UPCOMING") {
    query.status = "SCHEDULED";
    query.date = { $gte: today };
  } else if (filters.timeframe === "PAST") {
    query.status = { $ne: "CANCELLED" };
    query.date = { $lt: today };
  } else if (filters.timeframe === "CANCELLED") {
    query.status = "CANCELLED";
  }

  const meetings = await MeetingModel.find(query)
    .populate("organizer", "name email")
    .populate("workspaceId", "name")
    .sort({ date: 1, startTime: 1 })
    .lean();

  return { meetings };
};

export const getMeetingByIdService = async (meetingId: string) => {
  const meeting = await MeetingModel.findById(meetingId)
    .populate("organizer", "name email")
    .populate("workspaceId", "name")
    .lean();

  if (!meeting) {
    throw new NotFoundException("Meeting not found.");
  }

  const invitations = await MeetingInvitationModel.find({ meetingId })
    .populate("recipientUserId", "name email")
    .populate("invitedBy", "name email")
    .sort({ createdAt: -1 })
    .lean();

  return { meeting, invitations };
};

export const updateMeetingService = async (
  actorId: string,
  actorEmail: string,
  systemRole: string,
  meetingId: string,
  payload: {
    title?: string;
    description?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    timezone?: string;
    status?: MeetingStatusType;
    participantEmails?: string[];
  }
) => {
  const meeting = await MeetingModel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundException("Meeting not found.");
  }

  if (
    systemRole !== SystemRoles.SUPER_ADMIN &&
    String(meeting.organizer) !== String(actorId)
  ) {
    throw new UnauthorizedException(
      "Only the organizer or Super Admin can edit this meeting."
    );
  }

  if (payload.title !== undefined) meeting.title = payload.title.trim();
  if (payload.description !== undefined)
    meeting.description = payload.description.trim();
  if (payload.date !== undefined) meeting.date = payload.date;
  if (payload.startTime !== undefined) meeting.startTime = payload.startTime;
  if (payload.endTime !== undefined) meeting.endTime = payload.endTime;
  if (payload.timezone !== undefined) meeting.timezone = payload.timezone;
  if (payload.status !== undefined) meeting.status = payload.status;

  if (meeting.startTime >= meeting.endTime) {
    throw new BadRequestException("End time must be after start time.");
  }

  if (payload.participantEmails) {
    const newParticipants = await buildParticipants(payload.participantEmails);
    const existingMap = new Map(
      meeting.participants.map((p) => [p.email, p.status])
    );
    meeting.participants = newParticipants.map((p) => ({
      ...p,
      status: existingMap.get(p.email) || "PENDING",
    }));

    await syncInvitationsForMeeting(
      String(meeting._id),
      meeting.participants,
      actorId,
      actorEmail,
      meeting.title
    );
  }

  const googleStatus = await getGoogleIntegrationPublicStatus();
  if (
    googleStatus.isEnabled &&
    meeting.googleEventId &&
    meeting.status !== "CANCELLED"
  ) {
    const syncRes = await updateGoogleCalendarEvent(
      String(meeting.organizer),
      meeting.googleEventId,
      {
        title: meeting.title,
        description: meeting.description,
        date: meeting.date,
        startTime: meeting.startTime,
        endTime: meeting.endTime,
        timezone: meeting.timezone,
        attendeeEmails: meeting.participants.map((p) => p.email),
      }
    );
    meeting.googleSyncStatus = syncRes.synced ? "SYNCED" : "FAILED";
    meeting.googleSyncError = syncRes.error || null;
  }

  await meeting.save();

  await logActivity({
    action: "MEETING_UPDATED",
    actorId,
    actorEmail,
    targetType: "MEETING",
    targetId: String(meeting._id),
    description: `Updated meeting "${meeting.title}".`,
  });

  const populated = await MeetingModel.findById(meeting._id)
    .populate("organizer", "name email")
    .populate("workspaceId", "name")
    .lean();

  return { meeting: populated };
};

export const cancelMeetingService = async (
  actorId: string,
  actorEmail: string,
  systemRole: string,
  meetingId: string
) => {
  const meeting = await MeetingModel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundException("Meeting not found.");
  }

  if (
    systemRole !== SystemRoles.SUPER_ADMIN &&
    String(meeting.organizer) !== String(actorId)
  ) {
    throw new UnauthorizedException(
      "Only the organizer or Super Admin can cancel this meeting."
    );
  }

  meeting.status = "CANCELLED";
  meeting.participants = meeting.participants.map((p) => ({
    ...p,
    status: "CANCELLED",
  }));

  const googleStatus = await getGoogleIntegrationPublicStatus();
  if (googleStatus.isEnabled && meeting.googleEventId) {
    await cancelGoogleCalendarEvent(
      String(meeting.organizer),
      meeting.googleEventId
    );
  }

  await meeting.save();
  await MeetingInvitationModel.updateMany(
    { meetingId: meeting._id },
    { status: "CANCELLED" }
  );

  await logActivity({
    action: "MEETING_CANCELLED",
    actorId,
    actorEmail,
    targetType: "MEETING",
    targetId: String(meeting._id),
    description: `Cancelled meeting "${meeting.title}".`,
  });

  return { meeting };
};

export const deleteMeetingService = async (
  actorId: string,
  actorEmail: string,
  systemRole: string,
  meetingId: string
) => {
  const meeting = await MeetingModel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundException("Meeting not found.");
  }

  if (
    systemRole !== SystemRoles.SUPER_ADMIN &&
    String(meeting.organizer) !== String(actorId)
  ) {
    throw new UnauthorizedException(
      "Only the organizer or Super Admin can delete this meeting."
    );
  }

  const googleStatus = await getGoogleIntegrationPublicStatus();
  if (googleStatus.isEnabled && meeting.googleEventId) {
    await cancelGoogleCalendarEvent(
      String(meeting.organizer),
      meeting.googleEventId
    );
  }

  await Promise.all([
    MeetingInvitationModel.deleteMany({ meetingId: meeting._id }),
    MeetingModel.deleteOne({ _id: meeting._id }),
  ]);

  await logActivity({
    action: "MEETING_DELETED",
    actorId,
    actorEmail,
    targetType: "MEETING",
    targetId: meetingId,
    description: `Deleted meeting "${meeting.title}".`,
  });

  return { deletedMeetingId: meetingId };
};

export const getInvitationsService = async (
  userId: string,
  userEmail: string,
  systemRole: string,
  filters: { status?: string }
) => {
  const query: Record<string, any> = {};

  if (systemRole !== SystemRoles.SUPER_ADMIN) {
    query.$or = [
      { recipientUserId: userId },
      { recipientEmail: userEmail.toLowerCase() },
      { invitedBy: userId },
    ];
  }

  if (filters.status && filters.status !== "ALL") {
    query.status = filters.status;
  }

  const invitations = await MeetingInvitationModel.find(query)
    .populate("meetingId", "title date startTime endTime status mode meetingLink")
    .populate("recipientUserId", "name email")
    .populate("invitedBy", "name email")
    .sort({ sentAt: -1 })
    .lean();

  return { invitations };
};

export const sendMeetingInvitationsService = async (
  actorId: string,
  actorEmail: string,
  meetingId: string,
  emails: string[]
) => {
  const meeting = await MeetingModel.findById(meetingId);
  if (!meeting) {
    throw new NotFoundException("Meeting not found.");
  }

  const newParticipants = await buildParticipants(emails);
  const existingSet = new Set(meeting.participants.map((p) => p.email));

  const added: MeetingParticipant[] = [];
  for (const p of newParticipants) {
    if (!existingSet.has(p.email)) {
      meeting.participants.push(p);
      added.push(p);
    }
  }

  await meeting.save();
  await syncInvitationsForMeeting(
    String(meeting._id),
    added,
    actorId,
    actorEmail,
    meeting.title
  );

  return { addedCount: added.length, meeting };
};

export const sendInvitationReminderService = async (
  actorId: string,
  actorEmail: string,
  invitationId: string
) => {
  const invitation = await MeetingInvitationModel.findById(invitationId);
  if (!invitation) {
    throw new NotFoundException("Invitation not found.");
  }

  if (invitation.status !== "PENDING") {
    throw new BadRequestException(
      "Reminders can only be sent for pending invitations."
    );
  }

  invitation.reminderCount += 1;
  invitation.lastReminderAt = new Date();
  await invitation.save();

  await logActivity({
    action: "INVITATION_REMINDER_SENT",
    actorId,
    actorEmail,
    targetType: "INVITATION",
    targetId: String(invitation._id),
    description: `Sent invitation reminder #${invitation.reminderCount} to ${invitation.recipientEmail}.`,
  });

  return { invitation };
};

export const respondToInvitationService = async (
  userId: string,
  userEmail: string,
  systemRole: string,
  invitationId: string,
  status: "ACCEPTED" | "REJECTED"
) => {
  const invitation = await MeetingInvitationModel.findById(invitationId);
  if (!invitation) {
    throw new NotFoundException("Invitation not found.");
  }

  const isRecipient =
    String(invitation.recipientUserId) === String(userId) ||
    invitation.recipientEmail === userEmail.toLowerCase();

  if (!isRecipient && systemRole !== SystemRoles.SUPER_ADMIN) {
    throw new UnauthorizedException(
      "You are not authorized to respond to this invitation."
    );
  }

  if (invitation.status === "CANCELLED") {
    throw new BadRequestException("This meeting invitation was cancelled.");
  }

  invitation.status = status;
  invitation.respondedAt = new Date();
  await invitation.save();

  await MeetingModel.updateOne(
    {
      _id: invitation.meetingId,
      "participants.email": invitation.recipientEmail,
    },
    {
      $set: { "participants.$.status": status },
    }
  );

  await logActivity({
    action: `INVITATION_${status}`,
    actorId: userId,
    actorEmail: userEmail,
    targetType: "INVITATION",
    targetId: String(invitation._id),
    description: `${userEmail} ${status.toLowerCase()} meeting invitation.`,
  });

  return { invitation };
};
