import mongoose from "mongoose";
import UserModel from "../models/user.model";
import AccountModel from "../models/account.model";
import WorkspaceModel from "../models/workspace.model";
import MemberModel from "../models/member.model";
import RoleModel from "../models/roles-permission.model";
import ProjectModel from "../models/project.model";
import TaskModel from "../models/task.model";
import MeetingModel from "../models/meeting.model";
import MeetingInvitationModel from "../models/invitation.model";
import SystemSettingsModel from "../models/system-settings.model";
import ActivityLogModel from "../models/activity-log.model";
import { Roles, SystemRoles, SystemRoleType } from "../enums/role.enum";
import { ProviderEnum } from "../enums/account-provider.enum";
import { config } from "../config/app.config";
import { BadRequestException, NotFoundException } from "../utils/appError";
import { getGoogleIntegrationPublicStatus } from "./google.service";
import { logActivity } from "./activity-log.service";

export const ensureSuperAdminExists = async () => {
  const existing = await UserModel.findOne({
    systemRole: SystemRoles.SUPER_ADMIN,
  });
  if (existing) return existing;

  const email = config.SUPER_ADMIN_EMAIL.toLowerCase().trim();
  const password = config.SUPER_ADMIN_PASSWORD;

  let user = await UserModel.findOne({ email });
  if (user) {
    user.systemRole = SystemRoles.SUPER_ADMIN;
    user.isActive = true;
    if (!user.password) {
      user.password = password;
    }
    await user.save();

    const existingAccount = await AccountModel.findOne({
      userId: user._id,
      provider: ProviderEnum.EMAIL,
    });
    if (!existingAccount) {
      await AccountModel.create({
        userId: user._id,
        provider: ProviderEnum.EMAIL,
        providerId: email,
      });
    }
    return user;
  }

  const ownerRole = await RoleModel.findOne({ name: Roles.OWNER });

  user = new UserModel({
    name: "Super Admin",
    email,
    password,
    systemRole: SystemRoles.SUPER_ADMIN,
    isActive: true,
  });
  await user.save();

  await AccountModel.create({
    userId: user._id,
    provider: ProviderEnum.EMAIL,
    providerId: email,
  });

  if (ownerRole) {
    const workspace = await WorkspaceModel.create({
      name: "Platform HQ",
      description: "Default Super Admin workspace",
      owner: user._id,
    });
    await MemberModel.create({
      userId: user._id,
      workspaceId: workspace._id,
      role: ownerRole._id,
      joinedAt: new Date(),
    });
    user.currentWorkspace = workspace._id as mongoose.Types.ObjectId;
    await user.save();
  }

  console.log(`Seeded default Super Admin account: ${email}`);
  return user;
};

export const getSuperAdminOverviewService = async () => {
  const today = new Date().toISOString().slice(0, 10);

  const [
    totalUsers,
    totalAdmins,
    totalCompanies,
    totalMeetings,
    upcomingMeetings,
    pendingInvitations,
    googleStatus,
    recentLogs,
  ] = await Promise.all([
    UserModel.countDocuments(),
    UserModel.countDocuments({
      systemRole: { $in: [SystemRoles.ADMIN, SystemRoles.SUPER_ADMIN] },
    }),
    WorkspaceModel.countDocuments(),
    MeetingModel.countDocuments(),
    MeetingModel.countDocuments({
      status: "SCHEDULED",
      date: { $gte: today },
    }),
    MeetingInvitationModel.countDocuments({ status: "PENDING" }),
    getGoogleIntegrationPublicStatus(),
    ActivityLogModel.find().sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  return {
    stats: {
      totalUsers,
      totalAdmins,
      totalCompanies,
      totalMeetings,
      upcomingMeetings,
      pendingInvitations,
      googleIntegrationStatus: googleStatus,
    },
    recentLogs,
  };
};

export const getAllUsersService = async (filters: {
  search?: string;
  systemRole?: string;
  isActive?: string;
}) => {
  const query: Record<string, any> = {};

  if (filters.search) {
    query.$or = [
      { name: { $regex: filters.search, $options: "i" } },
      { email: { $regex: filters.search, $options: "i" } },
    ];
  }
  if (filters.systemRole && filters.systemRole !== "ALL") {
    query.systemRole = filters.systemRole;
  }
  if (filters.isActive === "true" || filters.isActive === "false") {
    query.isActive = filters.isActive === "true";
  }

  const users = await UserModel.find(query)
    .select("-password")
    .populate("currentWorkspace", "name")
    .sort({ createdAt: -1 })
    .lean();

  return { users };
};

export const createUserByAdminService = async (
  actorId: string,
  actorEmail: string,
  payload: {
    name: string;
    email: string;
    password: string;
    systemRole: SystemRoleType;
    isActive?: boolean;
  }
) => {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const existing = await UserModel.findOne({ email: normalizedEmail });
  if (existing) {
    throw new BadRequestException("A user with this email already exists.");
  }

  const user = new UserModel({
    name: payload.name.trim(),
    email: normalizedEmail,
    password: payload.password,
    systemRole: payload.systemRole,
    isActive: payload.isActive ?? true,
  });
  await user.save();

  await AccountModel.create({
    userId: user._id,
    provider: ProviderEnum.EMAIL,
    providerId: normalizedEmail,
  });

  const ownerRole = await RoleModel.findOne({ name: Roles.OWNER });
  if (ownerRole) {
    const workspace = await WorkspaceModel.create({
      name: `${user.name}'s Workspace`,
      description: `Workspace created for ${user.name}`,
      owner: user._id,
    });
    await MemberModel.create({
      userId: user._id,
      workspaceId: workspace._id,
      role: ownerRole._id,
      joinedAt: new Date(),
    });
    user.currentWorkspace = workspace._id as mongoose.Types.ObjectId;
    await user.save();
  }

  await logActivity({
    action: "USER_CREATED",
    actorId,
    actorEmail,
    targetType: "USER",
    targetId: String(user._id),
    description: `Created user ${user.email} with role ${user.systemRole}.`,
  });

  return { user: user.omitPassword() };
};

export const updateUserByAdminService = async (
  actorId: string,
  actorEmail: string,
  targetUserId: string,
  payload: {
    name?: string;
    email?: string;
    systemRole?: SystemRoleType;
    isActive?: boolean;
    password?: string;
  }
) => {
  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new NotFoundException("User not found.");
  }

  const previousRole = user.systemRole;

  if (
    String(user._id) === String(actorId) &&
    payload.systemRole &&
    payload.systemRole !== SystemRoles.SUPER_ADMIN
  ) {
    throw new BadRequestException(
      "You cannot demote your own Super Admin account."
    );
  }

  if (String(user._id) === String(actorId) && payload.isActive === false) {
    throw new BadRequestException(
      "You cannot deactivate your own Super Admin account."
    );
  }

  if (payload.email && payload.email.toLowerCase().trim() !== user.email) {
    const newEmail = payload.email.toLowerCase().trim();
    const duplicate = await UserModel.findOne({
      email: newEmail,
      _id: { $ne: user._id },
    });
    if (duplicate) {
      throw new BadRequestException("Email is already in use.");
    }
    user.email = newEmail;
    await AccountModel.updateOne(
      { userId: user._id, provider: ProviderEnum.EMAIL },
      { providerId: newEmail }
    );
  }

  if (payload.name !== undefined) user.name = payload.name.trim();
  if (payload.systemRole !== undefined) user.systemRole = payload.systemRole;
  if (payload.isActive !== undefined) user.isActive = payload.isActive;
  if (payload.password && payload.password.trim()) {
    user.password = payload.password.trim();
  }

  await user.save();

  const roleChanged = payload.systemRole && payload.systemRole !== previousRole;
  await logActivity({
    action: roleChanged ? "ROLE_CHANGED" : "USER_UPDATED",
    actorId,
    actorEmail,
    targetType: "USER",
    targetId: String(user._id),
    description: roleChanged
      ? `Changed role of ${user.email} from ${previousRole} to ${user.systemRole}.`
      : `Updated user ${user.email}.`,
  });

  return { user: user.omitPassword() };
};

export const deleteUserByAdminService = async (
  actorId: string,
  actorEmail: string,
  targetUserId: string
) => {
  if (String(actorId) === String(targetUserId)) {
    throw new BadRequestException("You cannot delete your own account.");
  }

  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new NotFoundException("User not found.");
  }
  if (user.systemRole === SystemRoles.SUPER_ADMIN) {
    throw new BadRequestException("Super Admin accounts cannot be deleted.");
  }

  await Promise.all([
    AccountModel.deleteMany({ userId: user._id }),
    MemberModel.deleteMany({ userId: user._id }),
    UserModel.deleteOne({ _id: user._id }),
  ]);

  await logActivity({
    action: "USER_DELETED",
    actorId,
    actorEmail,
    targetType: "USER",
    targetId: String(user._id),
    description: `Deleted user ${user.email}.`,
  });

  return { deletedUserId: targetUserId };
};

export const getAllAdminsService = async () => {
  const [admins, roles] = await Promise.all([
    UserModel.find({
      systemRole: { $in: [SystemRoles.SUPER_ADMIN, SystemRoles.ADMIN] },
    })
      .select("-password")
      .sort({ systemRole: -1, createdAt: -1 })
      .lean(),
    RoleModel.find().lean(),
  ]);

  return { admins, workspaceRoles: roles };
};

export const getAllCompaniesService = async () => {
  const workspaces = await WorkspaceModel.find()
    .populate("owner", "name email systemRole")
    .sort({ createdAt: -1 })
    .lean();

  const companies = await Promise.all(
    workspaces.map(async (ws) => {
      const [memberCount, projectCount, taskCount] = await Promise.all([
        MemberModel.countDocuments({ workspaceId: ws._id }),
        ProjectModel.countDocuments({ workspace: ws._id }),
        TaskModel.countDocuments({ workspace: ws._id }),
      ]);
      return {
        ...ws,
        memberCount,
        projectCount,
        taskCount,
      };
    })
  );

  return { companies };
};

export const getSystemSettingsService = async () => {
  let settings = await SystemSettingsModel.findOne();
  if (!settings) {
    settings = await SystemSettingsModel.create({});
  }
  return { settings };
};

export const updateSystemSettingsService = async (
  actorId: string,
  actorEmail: string,
  payload: {
    platformName?: string;
    supportEmail?: string;
    allowUserRegistration?: boolean;
    defaultTimezone?: string;
    maxWorkspacesPerUser?: number;
    maintenanceMode?: boolean;
  }
) => {
  let settings = await SystemSettingsModel.findOne();
  if (!settings) {
    settings = new SystemSettingsModel();
  }

  if (payload.platformName !== undefined)
    settings.platformName = payload.platformName.trim();
  if (payload.supportEmail !== undefined)
    settings.supportEmail = payload.supportEmail.trim().toLowerCase();
  if (payload.allowUserRegistration !== undefined)
    settings.allowUserRegistration = payload.allowUserRegistration;
  if (payload.defaultTimezone !== undefined)
    settings.defaultTimezone = payload.defaultTimezone.trim();
  if (payload.maxWorkspacesPerUser !== undefined)
    settings.maxWorkspacesPerUser = payload.maxWorkspacesPerUser;
  if (payload.maintenanceMode !== undefined)
    settings.maintenanceMode = payload.maintenanceMode;
  settings.updatedBy = actorId as any;

  await settings.save();

  await logActivity({
    action: "SYSTEM_SETTINGS_UPDATED",
    actorId,
    actorEmail,
    targetType: "SYSTEM_SETTINGS",
    targetId: String(settings._id),
    description: "Updated global system settings.",
  });

  return { settings };
};

export const getActivityLogsService = async (filters: {
  action?: string;
  limit?: number;
}) => {
  const query: Record<string, any> = {};
  if (filters.action && filters.action !== "ALL") {
    query.action = filters.action;
  }

  const logs = await ActivityLogModel.find(query)
    .populate("actor", "name email systemRole")
    .sort({ createdAt: -1 })
    .limit(filters.limit || 100)
    .lean();

  return { logs };
};
