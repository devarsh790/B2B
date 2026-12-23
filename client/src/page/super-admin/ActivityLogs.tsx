import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Loader } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getActivityLogsFn } from "@/lib/super-admin-api";

const ActivityLogs = () => {
  const [actionFilter, setActionFilter] = useState("ALL");

  const { data, isLoading } = useQuery({
    queryKey: ["activityLogs", actionFilter],
    queryFn: () => getActivityLogsFn({ action: actionFilter, limit: 150 }),
  });

  const logs = data?.logs || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Activity Logs</h2>
          <p className="text-sm text-muted-foreground">
            Audit trail of Super Admin logins, user changes, Google OAuth
            updates, meetings, and invitations.
          </p>
        </div>
        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger className="w-60">
            <SelectValue placeholder="Filter by Action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Actions</SelectItem>
            <SelectItem value="SUPER_ADMIN_LOGIN">Super Admin Login</SelectItem>
            <SelectItem value="USER_CREATED">User Created</SelectItem>
            <SelectItem value="USER_UPDATED">User Updated</SelectItem>
            <SelectItem value="USER_DELETED">User Deleted</SelectItem>
            <SelectItem value="ROLE_CHANGED">Role Changed</SelectItem>
            <SelectItem value="GOOGLE_OAUTH_ENABLED">
              Google OAuth Enabled
            </SelectItem>
            <SelectItem value="GOOGLE_OAUTH_DISABLED">
              Google OAuth Disabled
            </SelectItem>
            <SelectItem value="GOOGLE_CREDENTIALS_UPDATED">
              Google Credentials Updated
            </SelectItem>
            <SelectItem value="MEETING_CREATED">Meeting Created</SelectItem>
            <SelectItem value="MEETING_UPDATED">Meeting Updated</SelectItem>
            <SelectItem value="MEETING_CANCELLED">Meeting Cancelled</SelectItem>
            <SelectItem value="INVITATION_SENT">Invitation Sent</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Audit Events ({logs.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No activity logs recorded for this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-3 px-2 font-medium">Action</th>
                    <th className="py-3 px-2 font-medium">User</th>
                    <th className="py-3 px-2 font-medium">Date & Time</th>
                    <th className="py-3 px-2 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log._id} className="hover:bg-muted/40">
                      <td className="py-3 px-2 whitespace-nowrap">
                        <Badge variant="outline">{log.action}</Badge>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap text-muted-foreground">
                        {log.actorEmail}
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap text-muted-foreground">
                        {format(new Date(log.createdAt), "MMM d, yyyy HH:mm:ss")}
                      </td>
                      <td className="py-3 px-2">{log.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ActivityLogs;
