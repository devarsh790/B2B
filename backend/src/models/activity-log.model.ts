import mongoose, { Document, Schema } from "mongoose";

export interface ActivityLogDocument extends Document {
  action: string;
  actor: mongoose.Types.ObjectId | null;
  actorEmail: string;
  targetType: string;
  targetId: string;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const activityLogSchema = new Schema<ActivityLogDocument>(
  {
    action: { type: String, required: true, trim: true },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorEmail: { type: String, default: "system", trim: true },
    targetType: { type: String, default: "SYSTEM", trim: true },
    targetId: { type: String, default: "", trim: true },
    description: { type: String, required: true, trim: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ action: 1 });

const ActivityLogModel = mongoose.model<ActivityLogDocument>(
  "ActivityLog",
  activityLogSchema
);

export default ActivityLogModel;
