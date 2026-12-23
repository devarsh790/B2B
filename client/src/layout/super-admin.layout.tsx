import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Building2,
  Calendar,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plug,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Logo from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import useAuth from "@/hooks/api/use-auth";
import { logoutMutationFn } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { SUPER_ADMIN_ROUTES } from "@/routes/common/routePaths";

const navItems = [
  { label: "Overview", path: SUPER_ADMIN_ROUTES.OVERVIEW, icon: LayoutDashboard },
  { label: "User Management", path: SUPER_ADMIN_ROUTES.USERS, icon: Users },
  { label: "Admin Management", path: SUPER_ADMIN_ROUTES.ADMINS, icon: ShieldCheck },
  { label: "Company Management", path: SUPER_ADMIN_ROUTES.COMPANIES, icon: Building2 },
  { label: "Meeting Management", path: SUPER_ADMIN_ROUTES.MEETINGS, icon: Calendar },
  { label: "Invitations", path: SUPER_ADMIN_ROUTES.INVITATIONS, icon: Mail },
  { label: "Google Integration", path: SUPER_ADMIN_ROUTES.GOOGLE_INTEGRATION, icon: Plug },
  { label: "System Settings", path: SUPER_ADMIN_ROUTES.SETTINGS, icon: Settings },
  { label: "Activity Logs", path: SUPER_ADMIN_ROUTES.LOGS, icon: Activity },
];

const SuperAdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: authData } = useAuth();
  const user = authData?.user;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const { mutate: logout, isPending: loggingOut } = useMutation({
    mutationFn: logoutMutationFn,
    onSuccess: () => {
      queryClient.resetQueries({ queryKey: ["authUser"] });
      navigate("/");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </Link>
        );
      })}
      <Separator className="my-2" />
      <button
        type="button"
        onClick={() => setLogoutOpen(true)}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors text-left"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Logout</span>
      </button>
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-muted/30">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r bg-background">
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <Logo url={SUPER_ADMIN_ROUTES.OVERVIEW} />
          <span className="font-semibold tracking-tight">TeamSync</span>
          <Badge variant="secondary" className="ml-auto text-[10px]">
            SUPER ADMIN
          </Badge>
        </div>
        <div className="flex-1 overflow-y-auto py-2">{renderNav()}</div>
        {user?.currentWorkspace?._id && (
          <div className="border-t p-3">
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start gap-2"
              onClick={() =>
                navigate(`/workspace/${user.currentWorkspace._id}`)
              }
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Workspace
            </Button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-background border-r">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <div className="flex items-center gap-2">
                <Logo url={SUPER_ADMIN_ROUTES.OVERVIEW} />
                <span className="font-semibold">TeamSync</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              {renderNav(() => setMobileOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/95 backdrop-blur px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Super Admin Control Panel
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium leading-none">{user?.name}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
              Super Admin
            </Badge>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Logout Dialog */}
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sign out of Super Admin Panel?</DialogTitle>
            <DialogDescription>
              You will be logged out of your current session.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLogoutOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={loggingOut}
              onClick={() => logout()}
            >
              {loggingOut ? "Signing out..." : "Logout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminLayout;
