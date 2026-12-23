import mongoose, { Document, Schema } from "mongoose";

export type MeetingStatusType = "SCHEDULED" | "COMPLETED" | "CANCELLED";
export type MeetingModeType = "GOOGLE" | "INTERNAL";
export type ParticipantStatusType =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "CANCELLED";
export type GoogleSyncStatusType =
  | "SYNCED"
  | "NOT_SYNCED"
  | "FAILED"
  | "DISABLED";

export interface MeetingParticipant {
  userId?: mongoose.Types.ObjectId | null;
  email: string;
  name?: string;
  status: ParticipantStatusType;
}

export interface MeetingDocument extends Document {
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: string;
  organizer: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId | null;
  participants: MeetingParticipant[];
  status: MeetingStatusType;
  mode: MeetingModeType;
  meetingLink: string | null;
  googleEventId: string | null;
  googleSyncStatus: GoogleSyncStatusType;
  googleSyncError: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const participantSchema = new Schema<MeetingParticipant>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    email: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"],
      default: "PENDING",
    },
  },
  { _id: false }
);

const meetingSchema = new Schema<MeetingDocument>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    date: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    timezone: { type: String, default: "UTC", trim: true },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      default: null,
    },
    participants: { type: [participantSchema], default: [] },
    status: {
      type: String,
      enum: ["SCHEDULED", "COMPLETED", "CANCELLED"],
      default: "SCHEDULED",
    },
    mode: {
      type: String,
      enum: ["GOOGLE", "INTERNAL"],
      default: "INTERNAL",
    },
    meetingLink: { type: String, default: null },
    googleEventId: { type: String, default: null },
    googleSyncStatus: {
      type: String,
      enum: ["SYNCED", "NOT_SYNCED", "FAILED", "DISABLED"],
      default: "DISABLED",
    },
    googleSyncError: { type: String, default: null },
  },
  { timestamps: true }
);

meetingSchema.index({ date: 1, startTime: 1, organizer: 1 });

const MeetingModel = mongoose.model<MeetingDocument>("Meeting", meetingSchema);
export default MeetingModel;
