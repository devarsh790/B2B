import { z } from "zod";
import { SystemRoles } from "../enums/role.enum";

export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  systemRole: z
    .enum([SystemRoles.SUPER_ADMIN, SystemRoles.ADMIN, SystemRoles.USER])
    .default(SystemRoles.USER),
  isActive: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email().optional(),
  password: z.string().min(6).optional().or(z.literal("")),
  systemRole: z
    .enum([SystemRoles.SUPER_ADMIN, SystemRoles.ADMIN, SystemRoles.USER])
    .optional(),
  isActive: z.boolean().optional(),
});

export const googleIntegrationSchema = z.object({
  clientId: z.string().trim().min(1, "Google Client ID is required"),
  clientSecret: z.string().trim().optional(),
  projectId: z.string().trim().optional(),
  redirectUri: z.string().trim().url("Valid Redirect URI is required"),
});

export const toggleGoogleSchema = z.object({
  isEnabled: z.boolean(),
});

export const systemSettingsSchema = z.object({
  platformName: z.string().trim().min(1).max(100).optional(),
  supportEmail: z.string().trim().email().optional(),
  allowUserRegistration: z.boolean().optional(),
  defaultTimezone: z.string().trim().min(1).optional(),
  maxWorkspacesPerUser: z.number().int().min(1).max(100).optional(),
  maintenanceMode: z.boolean().optional(),
});

export const createMeetingSchema = z.object({
  title: z.string().trim().min(1, "Meeting title is required").max(200),
  description: z.string().trim().max(2000).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Start time must be HH:mm"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "End time must be HH:mm"),
  timezone: z.string().trim().min(1).default("UTC"),
  workspaceId: z.string().trim().nullable().optional(),
  participantEmails: z.array(z.string().trim().email()).optional(),
});

export const updateMeetingSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  timezone: z.string().trim().min(1).optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED"]).optional(),
  participantEmails: z.array(z.string().trim().email()).optional(),
});

export const sendInvitationsSchema = z.object({
  emails: z.array(z.string().trim().email()).min(1, "At least one email is required"),
});

export const respondInvitationSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});
