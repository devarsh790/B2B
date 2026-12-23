import API from "./axios-client";
import { SystemRoleType } from "@/types/api.type";

export interface SuperAdminOverviewResponse {
  stats: {
    totalUsers: number;
    totalAdmins: number;
    totalCompanies: number;
    totalMeetings: number;
    upcomingMeetings: number;
    pendingInvitations: number;
    googleIntegrationStatus: {
      isEnabled: boolean;
      status: string;
    };
  };
  recentLogs: ActivityLogItem[];
}

export interface AdminUserItem {
  _id: string;
  name: string;
  email: string;
  systemRole: SystemRoleType;
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string;
  currentWorkspace?: {
    _id: string;
    name: string;
  } | null;
}

export interface CompanySummaryItem {
  _id: string;
  name: string;
  description?: string;
  inviteCode: string;
  owner?: {
    _id: string;
    name: string;
    email: string;
    systemRole?: string;
  };
  memberCount: number;
  projectCount: number;
  taskCount: number;
  createdAt: string;
}

export interface GoogleIntegrationSettings {
  clientId: string;
  hasClientSecret: boolean;
  clientSecretMasked: string;
  projectId: string;
  redirectUri: string;
  isEnabled: boolean;
  status: "CONNECTED" | "DISCONNECTED" | "ERROR" | "DISABLED";
  lastTestedAt: string | null;
  lastTestMessage: string | null;
  updatedAt: string;
}

export interface GoogleAccountStatus {
  integrationEnabled: boolean;
  connected: boolean;
  account: {
    googleEmail: string;
    status: "CONNECTED" | "EXPIRED" | "REVOKED" | "DISCONNECTED";
    scopes: string[];
    tokenExpiresAt: string | null;
    lastSyncedAt: string | null;
  } | null;
}

export interface MeetingParticipantItem {
  userId?: string | null;
  email: string;
  name?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
}

export interface MeetingItem {
  _id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  organizer: {
    _id: string;
    name: string;
    email: string;
  };
  workspaceId?: {
    _id: string;
    name: string;
  } | null;
  participants: MeetingParticipantItem[];
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  mode: "GOOGLE" | "INTERNAL";
  meetingLink: string | null;
  googleEventId: string | null;
  googleSyncStatus: "SYNCED" | "NOT_SYNCED" | "FAILED" | "DISABLED";
  googleSyncError?: string | null;
  createdAt: string;
}

export interface MeetingInvitationItem {
  _id: string;
  meetingId: {
    _id: string;
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    status: string;
    mode: "GOOGLE" | "INTERNAL";
    meetingLink?: string | null;
  } | null;
  recipientEmail: string;
  recipientUserId?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  invitedBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";
  sentAt: string;
  respondedAt: string | null;
  reminderCount: number;
  lastReminderAt: string | null;
}

export interface SystemSettingsItem {
  _id: string;
  platformName: string;
  supportEmail: string;
  allowUserRegistration: boolean;
  defaultTimezone: string;
  maxWorkspacesPerUser: number;
  maintenanceMode: boolean;
  updatedAt: string;
}

export interface ActivityLogItem {
  _id: string;
  action: string;
  actorEmail: string;
  targetType: string;
  targetId: string;
  description: string;
  createdAt: string;
}

// Overview
export const getSuperAdminOverviewFn = async (): Promise<SuperAdminOverviewResponse> => {
  const res = await API.get("/super-admin/overview");
  return res.data;
};

// Users
export const getAdminUsersFn = async (params?: {
  search?: string;
  systemRole?: string;
  isActive?: string;
}): Promise<{ users: AdminUserItem[] }> => {
  const res = await API.get("/super-admin/users", { params });
  return res.data;
};

export const createAdminUserFn = async (data: {
  name: string;
  email: string;
  password: string;
  systemRole: SystemRoleType;
  isActive?: boolean;
}) => {
  const res = await API.post("/super-admin/users", data);
  return res.data;
};

export const updateAdminUserFn = async ({
  id,
  data,
}: {
  id: string;
  data: {
    name?: string;
    email?: string;
    password?: string;
    systemRole?: SystemRoleType;
    isActive?: boolean;
  };
}) => {
  const res = await API.put(`/super-admin/users/${id}`, data);
  return res.data;
};

export const deleteAdminUserFn = async (id: string) => {
  const res = await API.delete(`/super-admin/users/${id}`);
  return res.data;
};

// Admins & Companies
export const getAdminsFn = async (): Promise<{
  admins: AdminUserItem[];
  workspaceRoles: Array<{ _id: string; name: string; permissions: string[] }>;
}> => {
  const res = await API.get("/super-admin/admins");
  return res.data;
};

export const getCompaniesFn = async (): Promise<{
  companies: CompanySummaryItem[];
}> => {
  const res = await API.get("/super-admin/companies");
  return res.data;
};

// Google Integration (Super Admin)
export const getGoogleIntegrationSettingsFn = async (): Promise<{
  settings: GoogleIntegrationSettings;
}> => {
  const res = await API.get("/super-admin/google-integration");
  return res.data;
};

export const updateGoogleIntegrationSettingsFn = async (data: {
  clientId: string;
  clientSecret?: string;
  projectId?: string;
  redirectUri: string;
}) => {
  const res = await API.put("/super-admin/google-integration", data);
  return res.data;
};

export const toggleGoogleIntegrationFn = async (isEnabled: boolean) => {
  const res = await API.patch("/super-admin/google-integration/toggle", {
    isEnabled,
  });
  return res.data;
};

export const testGoogleIntegrationFn = async (): Promise<{
  success: boolean;
  message: string;
  settings: GoogleIntegrationSettings;
}> => {
  const res = await API.post("/super-admin/google-integration/test");
  return res.data;
};

// Google Public & Account Connection
export const getGooglePublicStatusFn = async (): Promise<{
  isEnabled: boolean;
  status: string;
}> => {
  const res = await API.get("/google/public-status");
  return res.data;
};

export const getGoogleAccountStatusFn = async (): Promise<GoogleAccountStatus> => {
  const res = await API.get("/google/status");
  return res.data;
};

export const startGoogleAccountConnectFn = async (
  returnTo?: string
): Promise<{ url: string }> => {
  const res = await API.get("/google/connect", { params: { returnTo } });
  return res.data;
};

export const disconnectGoogleAccountFn = async () => {
  const res = await API.post("/google/disconnect");
  return res.data;
};

// Meetings
export const getMeetingsFn = async (params?: {
  status?: string;
  timeframe?: string;
  workspaceId?: string;
}): Promise<{ meetings: MeetingItem[] }> => {
  const res = await API.get("/meetings", { params });
  return res.data;
};

export const getMeetingByIdFn = async (
  id: string
): Promise<{ meeting: MeetingItem; invitations: MeetingInvitationItem[] }> => {
  const res = await API.get(`/meetings/${id}`);
  return res.data;
};

export const createMeetingFn = async (data: {
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  workspaceId?: string | null;
  participantEmails?: string[];
}) => {
  const res = await API.post("/meetings", data);
  return res.data;
};

export const updateMeetingFn = async ({
  id,
  data,
}: {
  id: string;
  data: {
    title?: string;
    description?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    timezone?: string;
    status?: "SCHEDULED" | "COMPLETED" | "CANCELLED";
    participantEmails?: string[];
  };
}) => {
  const res = await API.put(`/meetings/${id}`, data);
  return res.data;
};

export const cancelMeetingFn = async (id: string) => {
  const res = await API.patch(`/meetings/${id}/cancel`);
  return res.data;
};

export const deleteMeetingFn = async (id: string) => {
  const res = await API.delete(`/meetings/${id}`);
  return res.data;
};

// Invitations
export const getInvitationsFn = async (params?: {
  status?: string;
}): Promise<{ invitations: MeetingInvitationItem[] }> => {
  const res = await API.get("/meetings/invitations", { params });
  return res.data;
};

export const sendMeetingInvitationsFn = async ({
  meetingId,
  emails,
}: {
  meetingId: string;
  emails: string[];
}) => {
  const res = await API.post(`/meetings/${meetingId}/invitations`, { emails });
  return res.data;
};

export const sendInvitationReminderFn = async (invitationId: string) => {
  const res = await API.post(`/meetings/invitations/${invitationId}/remind`);
  return res.data;
};

export const respondToInvitationFn = async ({
  invitationId,
  status,
}: {
  invitationId: string;
  status: "ACCEPTED" | "REJECTED";
}) => {
  const res = await API.patch(`/meetings/invitations/${invitationId}/respond`, {
    status,
  });
  return res.data;
};

// System Settings & Logs
export const getSystemSettingsFn = async (): Promise<{
  settings: SystemSettingsItem;
}> => {
  const res = await API.get("/super-admin/settings");
  return res.data;
};

export const updateSystemSettingsFn = async (data: {
  platformName?: string;
  supportEmail?: string;
  allowUserRegistration?: boolean;
  defaultTimezone?: string;
  maxWorkspacesPerUser?: number;
  maintenanceMode?: boolean;
}) => {
  const res = await API.put("/super-admin/settings", data);
  return res.data;
};

export const getActivityLogsFn = async (params?: {
  action?: string;
  limit?: number;
}): Promise<{ logs: ActivityLogItem[] }> => {
  const res = await API.get("/super-admin/activity-logs", { params });
  return res.data;
};
