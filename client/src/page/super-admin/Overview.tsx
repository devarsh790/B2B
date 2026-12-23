import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  Calendar,
  CalendarClock,
  Loader,
  Mail,
  Plug,
  ShieldCheck,
  Users,
} from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getSuperAdminOverviewFn } from "@/lib/super-admin-api";
import { SUPER_ADMIN_ROUTES } from "@/routes/common/routePaths";

const SuperAdminOverview = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ["superAdminOverview"],
    queryFn: getSuperAdminOverviewFn,
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const stats = data?.stats;
  const googleEnabled = stats?.googleIntegrationStatus?.isEnabled;

  const cards = [
    {
      title: "Total Users",
      value: stats?.totalUsers ?? 0,
      icon: Users,
      path: SUPER_ADMIN_ROUTES.USERS,
    },
    {
      title: "Total Admins",
      value: stats?.totalAdmins ?? 0,
      icon: ShieldCheck,
      path: SUPER_ADMIN_ROUTES.ADMINS,
    },
    {
      title: "Total Companies",
      value: stats?.totalCompanies ?? 0,
      icon: Building2,
      path: SUPER_ADMIN_ROUTES.COMPANIES,
    },
    {
      title: "Total Meetings",
      value: stats?.totalMeetings ?? 0,
      icon: Calendar,
      path: SUPER_ADMIN_ROUTES.MEETINGS,
    },
    {
      title: "Upcoming Meetings",
      value: stats?.upcomingMeetings ?? 0,
      icon: CalendarClock,
      path: SUPER_ADMIN_ROUTES.MEETINGS,
    },
    {
      title: "Pending Invitations",
      value: stats?.pendingInvitations ?? 0,
      icon: Mail,
      path: SUPER_ADMIN_ROUTES.INVITATIONS,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Platform Overview</h2>
          <p className="text-sm text-muted-foreground">
            Monitor users, companies, meetings, invitations, and Google integration status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate(SUPER_ADMIN_ROUTES.GOOGLE_INTEGRATION)}
          >
            <Plug className="h-4 w-4 mr-2" />
            Google Settings
          </Button>
          <Button onClick={() => navigate(SUPER_ADMIN_ROUTES.MEETINGS)}>
            <Calendar className="h-4 w-4 mr-2" />
            Manage Meetings
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card
            key={card.title}
            className="cursor-pointer transition-shadow hover:shadow-md"
            onClick={() => navigate(card.path)}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        ))}

        <Card
          className="cursor-pointer transition-shadow hover:shadow-md sm:col-span-2"
          onClick={() => navigate(SUPER_ADMIN_ROUTES.GOOGLE_INTEGRATION)}
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Google Integration Status
            </CardTitle>
            <Plug className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold">
                {googleEnabled ? "Enabled (Mode A)" : "Disabled (Internal Mode B)"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {googleEnabled
                  ? "Google OAuth, Calendar & Meet link generation active."
                  : "All B2B & internal meeting features operate independently without Google APIs."}
              </p>
            </div>
            <Badge
              className={
                googleEnabled
                  ? "bg-emerald-600 text-white"
                  : "bg-amber-100 text-amber-800"
              }
            >
              {stats?.googleIntegrationStatus?.status || "DISABLED"}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Logs */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-base">Recent System Activity</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(SUPER_ADMIN_ROUTES.LOGS)}
          >
            View all
          </Button>
        </CardHeader>
        <CardContent>
          {!data?.recentLogs?.length ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              No activity recorded yet.
            </p>
          ) : (
            <div className="divide-y">
              {data.recentLogs.map((log) => (
                <div
                  key={log._id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[11px]">
                        {log.action}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        by {log.actorEmail}
                      </span>
                    </div>
                    <p className="text-sm mt-1">{log.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.createdAt), "MMM d, yyyy HH:mm")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SuperAdminOverview;
