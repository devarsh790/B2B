import ActivityLogModel from "../models/activity-log.model";
import mongoose from "mongoose";

export const logActivity = async (params: {
  action: string;
  actorId?: string | mongoose.Types.ObjectId | null;
  actorEmail?: string;
  targetType?: string;
  targetId?: string;
  description: string;
  metadata?: Record<string, unknown>;
}) => {
  try {
    await ActivityLogModel.create({
      action: params.action,
      actor: params.actorId || null,
      actorEmail: params.actorEmail || "system",
      targetType: params.targetType || "SYSTEM",
      targetId: params.targetId || "",
      description: params.description,
      metadata: params.metadata || {},
    });
  } catch (error) {
    console.error("Failed to write activity log:", error);
  }
};
