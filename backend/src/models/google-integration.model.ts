import mongoose, { Document, Schema } from "mongoose";

export type GoogleIntegrationStatusType =
  | "CONNECTED"
  | "DISCONNECTED"
  | "ERROR"
  | "DISABLED";

export interface GoogleIntegrationDocument extends Document {
  clientId: string;
  clientSecretEncrypted: string;
  projectId: string;
  redirectUri: string;
  isEnabled: boolean;
  status: GoogleIntegrationStatusType;
  lastTestedAt: Date | null;
  lastTestMessage: string | null;
  updatedBy: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const googleIntegrationSchema = new Schema<GoogleIntegrationDocument>(
  {
    clientId: { type: String, default: "", trim: true },
    clientSecretEncrypted: { type: String, default: "" },
    projectId: { type: String, default: "", trim: true },
    redirectUri: {
      type: String,
      default: "http://localhost:8000/api/auth/google/callback",
      trim: true,
    },
    isEnabled: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["CONNECTED", "DISCONNECTED", "ERROR", "DISABLED"],
      default: "DISABLED",
    },
    lastTestedAt: { type: Date, default: null },
    lastTestMessage: { type: String, default: null },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

const GoogleIntegrationModel = mongoose.model<GoogleIntegrationDocument>(
  "GoogleIntegrationSettings",
  googleIntegrationSchema
);

export default GoogleIntegrationModel;
