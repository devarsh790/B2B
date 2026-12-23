import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader, Settings } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  getSystemSettingsFn,
  updateSystemSettingsFn,
} from "@/lib/super-admin-api";
import { toast } from "@/hooks/use-toast";

const SystemSettings = () => {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["systemSettings"],
    queryFn: getSystemSettingsFn,
  });

  const [formState, setFormState] = useState({
    platformName: "TeamSync",
    supportEmail: "support@teamsync.com",
    defaultTimezone: "UTC",
    maxWorkspacesPerUser: 10,
    allowUserRegistration: true,
    maintenanceMode: false,
  });

  useEffect(() => {
    if (data?.settings) {
      setFormState({
        platformName: data.settings.platformName,
        supportEmail: data.settings.supportEmail,
        defaultTimezone: data.settings.defaultTimezone,
        maxWorkspacesPerUser: data.settings.maxWorkspacesPerUser,
        allowUserRegistration: data.settings.allowUserRegistration,
        maintenanceMode: data.settings.maintenanceMode,
      });
    }
  }, [data]);

  const mutation = useMutation({
    mutationFn: updateSystemSettingsFn,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["systemSettings"] });
      toast({ title: "Saved", description: res.message, variant: "success" });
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
        <h2 className="text-2xl font-bold tracking-tight">System Settings</h2>
        <p className="text-sm text-muted-foreground">
          Configure global platform policies, registration controls, and
          defaults.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Global Application Configuration
          </CardTitle>
          <CardDescription>
            Changes take effect immediately across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              mutation.mutate(formState);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Platform Name</Label>
                <Input
                  required
                  value={formState.platformName}
                  onChange={(e) =>
                    setFormState({ ...formState, platformName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Support Email</Label>
                <Input
                  type="email"
                  required
                  value={formState.supportEmail}
                  onChange={(e) =>
                    setFormState({ ...formState, supportEmail: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Default Timezone</Label>
                <Input
                  required
                  value={formState.defaultTimezone}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      defaultTimezone: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Max Workspaces Per User</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={formState.maxWorkspacesPerUser}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      maxWorkspacesPerUser: Number(e.target.value) || 1,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="allowReg"
                  checked={formState.allowUserRegistration}
                  onCheckedChange={(checked) =>
                    setFormState({
                      ...formState,
                      allowUserRegistration: Boolean(checked),
                    })
                  }
                />
                <Label htmlFor="allowReg" className="cursor-pointer">
                  Allow new user self-registration
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="maintMode"
                  checked={formState.maintenanceMode}
                  onCheckedChange={(checked) =>
                    setFormState({
                      ...formState,
                      maintenanceMode: Boolean(checked),
                    })
                  }
                />
                <Label htmlFor="maintMode" className="cursor-pointer">
                  Enable Maintenance Mode
                </Label>
              </div>
            </div>

            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save System Settings"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default SystemSettings;
