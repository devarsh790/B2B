import { DashboardSkeleton } from "@/components/skeleton-loaders/dashboard-skeleton";
import useAuth from "@/hooks/api/use-auth";
import { Navigate, Outlet } from "react-router-dom";

const SuperAdminRoute = () => {
  const { data: authData, isLoading } = useAuth();
  const user = authData?.user;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.systemRole !== "SUPER_ADMIN") {
    return <Navigate to={`/workspace/${user.currentWorkspace?._id}`} replace />;
  }

  return <Outlet />;
};

export default SuperAdminRoute;
