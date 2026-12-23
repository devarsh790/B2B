import GoogleOAuthFailure from "@/page/auth/GoogleOAuthFailure";
import SignIn from "@/page/auth/Sign-in";
import SignUp from "@/page/auth/Sign-up";
import WorkspaceDashboard from "@/page/workspace/Dashboard";
import Members from "@/page/workspace/Members";
import WorkspaceMeetings from "@/page/workspace/Meetings";
import ProjectDetails from "@/page/workspace/ProjectDetails";
import Settings from "@/page/workspace/Settings";
import Tasks from "@/page/workspace/Tasks";
import {
  AUTH_ROUTES,
  BASE_ROUTE,
  PROTECTED_ROUTES,
  SUPER_ADMIN_ROUTES,
} from "./routePaths";
import InviteUser from "@/page/invite/InviteUser";
import SuperAdminOverview from "@/page/super-admin/Overview";
import UserManagement from "@/page/super-admin/UserManagement";
import AdminManagement from "@/page/super-admin/AdminManagement";
import CompanyManagement from "@/page/super-admin/CompanyManagement";
import MeetingManagement from "@/page/super-admin/MeetingManagement";
import Invitations from "@/page/super-admin/Invitations";
import GoogleIntegration from "@/page/super-admin/GoogleIntegration";
import SystemSettings from "@/page/super-admin/SystemSettings";
import ActivityLogs from "@/page/super-admin/ActivityLogs";

export const authenticationRoutePaths = [
  { path: AUTH_ROUTES.SIGN_IN, element: <SignIn /> },
  { path: AUTH_ROUTES.SIGN_UP, element: <SignUp /> },
  { path: AUTH_ROUTES.GOOGLE_OAUTH_CALLBACK, element: <GoogleOAuthFailure /> },
];

export const protectedRoutePaths = [
  { path: PROTECTED_ROUTES.WORKSPACE, element: <WorkspaceDashboard /> },
  { path: PROTECTED_ROUTES.TASKS, element: <Tasks /> },
  { path: PROTECTED_ROUTES.MEETINGS, element: <WorkspaceMeetings /> },
  { path: PROTECTED_ROUTES.MEMBERS, element: <Members /> },
  { path: PROTECTED_ROUTES.SETTINGS, element: <Settings /> },
  { path: PROTECTED_ROUTES.PROJECT_DETAILS, element: <ProjectDetails /> },
];

export const superAdminRoutePaths = [
  { path: SUPER_ADMIN_ROUTES.OVERVIEW, element: <SuperAdminOverview /> },
  { path: SUPER_ADMIN_ROUTES.USERS, element: <UserManagement /> },
  { path: SUPER_ADMIN_ROUTES.ADMINS, element: <AdminManagement /> },
  { path: SUPER_ADMIN_ROUTES.COMPANIES, element: <CompanyManagement /> },
  { path: SUPER_ADMIN_ROUTES.MEETINGS, element: <MeetingManagement /> },
  { path: SUPER_ADMIN_ROUTES.INVITATIONS, element: <Invitations /> },
  {
    path: SUPER_ADMIN_ROUTES.GOOGLE_INTEGRATION,
    element: <GoogleIntegration />,
  },
  { path: SUPER_ADMIN_ROUTES.SETTINGS, element: <SystemSettings /> },
  { path: SUPER_ADMIN_ROUTES.LOGS, element: <ActivityLogs /> },
];

export const baseRoutePaths = [
  { path: BASE_ROUTE.INVITE_URL, element: <InviteUser /> },
];
