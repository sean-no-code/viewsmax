import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { isAgencyAdmin } from "@/lib/access";

// Agency management pages (Users, reports, branding): the owner of a live
// agency plan and its agency admins. Sits inside ProtectedRoute, so the user is
// already loaded; anyone else goes to the dashboard home. The backend enforces
// the same rule (agency.admin middleware).
const AgencyAdminRoute = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  if (!isAgencyAdmin(user)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

export default AgencyAdminRoute;
