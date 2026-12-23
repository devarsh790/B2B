import mongoose, { Document, Schema } from "mongoose";
import { ParticipantStatusType } from "./meeting.model";

export interface MeetingInvitationDocument extends Document {
  meetingId: mongoose.Types.ObjectId;
  recipientEmail: string;
  recipientUserId: mongoose.Types.ObjectId | null;
  invitedBy: mongoose.Types.ObjectId;
  status: ParticipantStatusType;
  sentAt: Date;
  respondedAt: Date | null;
  reminderCount: number;
  lastReminderAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const meetingInvitationSchema = new Schema<MeetingInvitationDocument>(
  {
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Meeting",
      required: true,
    },
    recipientEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    recipientUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"],
      default: "PENDING",
    },
    sentAt: { type: Date, default: Date.now },
    respondedAt: { type: Date, default: null },
    reminderCount: { type: Number, default: 0 },
    lastReminderAt: { type: Date, default: null },
  },
  { timestamps: true }
);

meetingInvitationSchema.index(
  { meetingId: 1, recipientEmail: 1 },
  { unique: true }
);

const MeetingInvitationModel = mongoose.model<MeetingInvitationDocument>(
  "MeetingInvitation",
  meetingInvitationSchema
);

export default MeetingInvitationModel;
