import { useQuery } from "@tanstack/react-query";
import { Building2, FolderKanban, Loader, Users, CheckSquare } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getCompaniesFn } from "@/lib/super-admin-api";

const CompanyManagement = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["companiesList"],
    queryFn: getCompaniesFn,
  });

  const companies = data?.companies || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Company Management</h2>
        <p className="text-sm text-muted-foreground">
          View all B2B company workspaces, owners, members, projects, and tasks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            All Companies / Workspaces ({companies.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : companies.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No companies created yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-3 px-2 font-medium">Company</th>
                    <th className="py-3 px-2 font-medium">Owner</th>
                    <th className="py-3 px-2 font-medium">Members</th>
                    <th className="py-3 px-2 font-medium">Projects</th>
                    <th className="py-3 px-2 font-medium">Tasks</th>
                    <th className="py-3 px-2 font-medium">Invite Code</th>
                    <th className="py-3 px-2 font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {companies.map((c) => (
                    <tr key={c._id} className="hover:bg-muted/40">
                      <td className="py-3 px-2">
                        <div className="font-medium">{c.name}</div>
                        {c.description && (
                          <div className="text-xs text-muted-foreground truncate max-w-xs">
                            {c.description}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <div className="font-medium">
                          {c.owner?.name || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {c.owner?.email}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          {c.memberCount}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1">
                          <FolderKanban className="h-3.5 w-3.5 text-muted-foreground" />
                          {c.projectCount}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1">
                          <CheckSquare className="h-3.5 w-3.5 text-muted-foreground" />
                          {c.taskCount}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {c.inviteCode}
                        </Badge>
                      </td>
                      <td className="py-3 px-2 text-muted-foreground whitespace-nowrap">
                        {format(new Date(c.createdAt), "MMM d, yyyy")}
                      </td>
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

export default CompanyManagement;
