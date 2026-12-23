import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminsFn, updateAdminUserFn } from "@/lib/super-admin-api";
import { toast } from "@/hooks/use-toast";

const AdminManagement = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["adminsList"],
    queryFn: getAdminsFn,
  });

  const demoteMutation = useMutation({
    mutationFn: (id: string) =>
      updateAdminUserFn({ id, data: { systemRole: "USER" } }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["adminsList"] });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      toast({ title: "Updated", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Admin Management</h2>
        <p className="text-sm text-muted-foreground">
          Review Super Admins, platform Admins, and workspace RBAC permission matrices.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Platform Administrators ({data?.admins?.length || 0})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {data?.admins?.map((admin) => (
              <div
                key={admin._id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{admin.name}</span>
                    <Badge
                      variant={
                        admin.systemRole === "SUPER_ADMIN"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {admin.systemRole}
                    </Badge>
                    <Badge
                      className={
                        admin.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-800"
                      }
                    >
                      {admin.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {admin.email}
                  </p>
                </div>

                {admin.systemRole === "ADMIN" ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={demoteMutation.isPending}
                    onClick={() => demoteMutation.mutate(admin._id)}
                  >
                    Revoke Admin Role
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Protected Super Admin
                  </span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Workspace Role Permissions Matrix
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {data?.workspaceRoles?.map((role) => (
            <div key={role._id} className="border rounded-lg p-4">
              <div className="font-semibold text-sm mb-2">{role.name}</div>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((perm) => (
                  <Badge key={perm} variant="outline" className="text-xs">
                    {perm}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminManagement;
