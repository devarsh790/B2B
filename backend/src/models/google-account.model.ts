import mongoose, { Document, Schema } from "mongoose";

export type GoogleAccountStatusType =
  | "CONNECTED"
  | "EXPIRED"
  | "REVOKED"
  | "DISCONNECTED";

export interface GoogleAccountDocument extends Document {
  userId: mongoose.Types.ObjectId;
  googleEmail: string;
  googleId: string;
  accessTokenEncrypted: string;
  refreshTokenEncrypted: string;
  tokenExpiresAt: Date | null;
  scopes: string[];
  status: GoogleAccountStatusType;
  lastSyncedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const googleAccountSchema = new Schema<GoogleAccountDocument>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    googleEmail: { type: String, default: "", trim: true, lowercase: true },
    googleId: { type: String, default: "", trim: true },
    accessTokenEncrypted: { type: String, default: "" },
    refreshTokenEncrypted: { type: String, default: "" },
    tokenExpiresAt: { type: Date, default: null },
    scopes: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["CONNECTED", "EXPIRED", "REVOKED", "DISCONNECTED"],
      default: "DISCONNECTED",
    },
    lastSyncedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const GoogleAccountModel = mongoose.model<GoogleAccountDocument>(
  "GoogleAccountConnection",
  googleAccountSchema
);

export default GoogleAccountModel;
