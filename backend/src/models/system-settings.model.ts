import mongoose, { Document, Schema } from "mongoose";

export interface SystemSettingsDocument extends Document {
  platformName: string;
  supportEmail: string;
  allowUserRegistration: boolean;
  defaultTimezone: string;
  maxWorkspacesPerUser: number;
  maintenanceMode: boolean;
  updatedBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const systemSettingsSchema = new Schema<SystemSettingsDocument>(
  {
    platformName: { type: String, default: "TeamSync", trim: true },
    supportEmail: {
      type: String,
      default: "support@teamsync.com",
      trim: true,
      lowercase: true,
    },
    allowUserRegistration: { type: Boolean, default: true },
    defaultTimezone: { type: String, default: "UTC", trim: true },
    maxWorkspacesPerUser: { type: Number, default: 10, min: 1 },
    maintenanceMode: { type: Boolean, default: false },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

const SystemSettingsModel = mongoose.model<SystemSettingsDocument>(
  "SystemSettings",
  systemSettingsSchema
);

export default SystemSettingsModel;
