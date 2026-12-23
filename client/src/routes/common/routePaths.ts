export const isAuthRoute = (pathname: string): boolean => {
  return Object.values(AUTH_ROUTES).includes(pathname);
};

export const AUTH_ROUTES = {
  SIGN_IN: "/",
  SIGN_UP: "/sign-up",
  GOOGLE_OAUTH_CALLBACK: "/google/oauth/callback",
};

export const PROTECTED_ROUTES = {
  WORKSPACE: "/workspace/:workspaceId",
  TASKS: "/workspace/:workspaceId/tasks",
  MEETINGS: "/workspace/:workspaceId/meetings",
  MEMBERS: "/workspace/:workspaceId/members",
  SETTINGS: "/workspace/:workspaceId/settings",
  PROJECT_DETAILS: "/workspace/:workspaceId/project/:projectId",
};

export const SUPER_ADMIN_ROUTES = {
  OVERVIEW: "/super-admin",
  USERS: "/super-admin/users",
  ADMINS: "/super-admin/admins",
  COMPANIES: "/super-admin/companies",
  MEETINGS: "/super-admin/meetings",
  INVITATIONS: "/super-admin/invitations",
  GOOGLE_INTEGRATION: "/super-admin/google-integration",
  SETTINGS: "/super-admin/settings",
  LOGS: "/super-admin/logs",
};

export const BASE_ROUTE = {
  INVITE_URL: "/invite/workspace/:inviteCode/join",
};
