import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  KeyRound,
  Loader,
  Plug,
  RefreshCw,
  Unplug,
} from "lucide-react";
import { format } from "date-fns";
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
import { Badge } from "@/components/ui/badge";
import {
  disconnectGoogleAccountFn,
  getGoogleAccountStatusFn,
  getGoogleIntegrationSettingsFn,
  startGoogleAccountConnectFn,
  testGoogleIntegrationFn,
  toggleGoogleIntegrationFn,
  updateGoogleIntegrationSettingsFn,
} from "@/lib/super-admin-api";
import { toast } from "@/hooks/use-toast";

const GoogleIntegration = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [projectId, setProjectId] = useState("");
  const [redirectUri, setRedirectUri] = useState(
    "http://localhost:8000/api/auth/google/callback"
  );

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ["googleIntegrationSettings"],
    queryFn: getGoogleIntegrationSettingsFn,
  });

  const { data: accountData, isLoading: accountLoading } = useQuery({
    queryKey: ["googleAccountStatus"],
    queryFn: getGoogleAccountStatusFn,
  });

  const settings = settingsData?.settings;

  useEffect(() => {
    if (settings) {
      setClientId(settings.clientId || "");
      setProjectId(settings.projectId || "");
      setRedirectUri(
        settings.redirectUri ||
          "http://localhost:8000/api/auth/google/callback"
      );
      setClientSecret("");
    }
  }, [settings]);

  useEffect(() => {
    const connectResult = searchParams.get("googleConnect");
    if (connectResult === "success") {
      toast({
        title: "Google Account Connected",
        description: "Google Calendar & Meet permissions are now active.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["googleAccountStatus"] });
      setSearchParams({});
    } else if (connectResult === "error") {
      toast({
        title: "Google Connection Failed",
        description:
          searchParams.get("reason") || "Could not connect Google account.",
        variant: "destructive",
      });
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, queryClient]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["googleIntegrationSettings"] });
    queryClient.invalidateQueries({ queryKey: ["googleAccountStatus"] });
    queryClient.invalidateQueries({ queryKey: ["googlePublicStatus"] });
    queryClient.invalidateQueries({ queryKey: ["superAdminOverview"] });
  };

  const saveMutation = useMutation({
    mutationFn: updateGoogleIntegrationSettingsFn,
    onSuccess: (res) => {
      invalidateAll();
      setClientSecret("");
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

  const toggleMutation = useMutation({
    mutationFn: toggleGoogleIntegrationFn,
    onSuccess: (res) => {
      invalidateAll();
      toast({ title: "Updated", description: res.message, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: "Cannot Enable Google OAuth",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const testMutation = useMutation({
    mutationFn: testGoogleIntegrationFn,
    onSuccess: (res) => {
      invalidateAll();
      toast({
        title: res.success ? "Test Passed" : "Test Failed",
        description: res.message,
        variant: res.success ? "success" : "destructive",
      });
    },
    onError: (err) => {
      toast({
        title: "Test Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const connectMutation = useMutation({
    mutationFn: () =>
      startGoogleAccountConnectFn("/super-admin/google-integration"),
    onSuccess: (res) => {
      window.location.href = res.url;
    },
    onError: (err) => {
      toast({
        title: "Connection Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectGoogleAccountFn,
    onSuccess: (res) => {
      invalidateAll();
      toast({
        title: "Disconnected",
        description: res.message,
        variant: "success",
      });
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Google Integration Settings
          </h2>
          <p className="text-sm text-muted-foreground">
            Dynamically configure Google OAuth credentials, test connectivity, or
            switch to Internal Mode without editing .env files.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            className={
              settings?.isEnabled
                ? "bg-emerald-600 text-white"
                : "bg-amber-100 text-amber-800"
            }
          >
            {settings?.isEnabled ? "ENABLED (MODE A)" : "DISABLED (MODE B)"}
          </Badge>
          <Button
            variant={settings?.isEnabled ? "destructive" : "default"}
            disabled={toggleMutation.isPending}
            onClick={() => toggleMutation.mutate(!settings?.isEnabled)}
          >
            {settings?.isEnabled
              ? "Disable Google OAuth"
              : "Enable Google OAuth"}
          </Button>
        </div>
      </div>

      {!settings?.isEnabled && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">
              Google Integration is Currently Disabled (Internal Mode Active)
            </p>
            <p className="mt-0.5 text-amber-800">
              Email/password login, B2B workspaces, internal meetings, and
              internal invitations continue operating normally. Google Meet
              links and Google Calendar APIs are not called.
            </p>
          </div>
        </div>
      )}

      {/* OAuth Credentials Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            Google OAuth 2.0 Credentials
          </CardTitle>
          <CardDescription>
            Secrets are encrypted at rest with AES-256-GCM and never returned in
            API responses. Updating credentials invalidates old Google account
            tokens.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate({
                clientId,
                clientSecret: clientSecret || undefined,
                projectId,
                redirectUri,
              });
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="clientId">Google Client ID</Label>
                <Input
                  id="clientId"
                  required
                  placeholder="xxxx.apps.googleusercontent.com"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="clientSecret">
                  Google Client Secret{" "}
                  {settings?.hasClientSecret && (
                    <span className="text-xs text-muted-foreground font-normal">
                      (Saved: {settings.clientSecretMasked})
                    </span>
                  )}
                </Label>
                <Input
                  id="clientSecret"
                  type="password"
                  placeholder={
                    settings?.hasClientSecret
                      ? "Leave blank to keep existing secret"
                      : "Enter Google Client Secret"
                  }
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="projectId">Google Project ID</Label>
                <Input
                  id="projectId"
                  placeholder="my-gcp-project-id"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="redirectUri">OAuth Redirect URI</Label>
                <Input
                  id="redirectUri"
                  required
                  value={redirectUri}
                  onChange={(e) => setRedirectUri(e.target.value)}
                />
              </div>
            </div>

            {settings?.lastTestMessage && (
              <div className="text-xs text-muted-foreground flex items-center gap-2 pt-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  Last test ({settings.status}): {settings.lastTestMessage}
                  {settings.lastTestedAt &&
                    ` (${format(new Date(settings.lastTestedAt), "MMM d, HH:mm")})`}
                </span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save Credentials"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={testMutation.isPending}
                onClick={() => testMutation.mutate()}
              >
                <FlaskConical className="h-4 w-4 mr-2" />
                {testMutation.isPending
                  ? "Testing..."
                  : "Test Google OAuth Configuration"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Google Account Connection */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Plug className="h-4 w-4" />
            Google Account Connection (Calendar & Meet)
          </CardTitle>
          <CardDescription>
            Connect your Google account to create Google Calendar events,
            generate Google Meet links, and sync meeting updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {accountLoading ? (
            <Loader className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">
                    {accountData?.connected
                      ? accountData.account?.googleEmail
                      : "No Google account connected"}
                  </span>
                  <Badge variant="outline">
                    {accountData?.account?.status || "DISCONNECTED"}
                  </Badge>
                </div>
                {accountData?.account?.tokenExpiresAt && (
                  <p className="text-xs text-muted-foreground">
                    Access token expires:{" "}
                    {format(
                      new Date(accountData.account.tokenExpiresAt),
                      "MMM d, yyyy HH:mm"
                    )}{" "}
                    (auto-refreshes when expired)
                  </p>
                )}
                {accountData?.account?.scopes?.length ? (
                  <p className="text-xs text-muted-foreground">
                    Scopes: {accountData.account.scopes.join(", ")}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {accountData?.connected ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!settings?.isEnabled || connectMutation.isPending}
                      onClick={() => connectMutation.mutate()}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Reconnect
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={disconnectMutation.isPending}
                      onClick={() => disconnectMutation.mutate()}
                    >
                      <Unplug className="h-4 w-4 mr-2" />
                      Disconnect
                    </Button>
                  </>
                ) : (
                  <Button
                    disabled={!settings?.isEnabled || connectMutation.isPending}
                    onClick={() => connectMutation.mutate()}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    {settings?.isEnabled
                      ? "Connect Google Account"
                      : "Enable Google OAuth First"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default GoogleIntegration;
