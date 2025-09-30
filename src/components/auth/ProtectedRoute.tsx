import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/FinalAuthContext";
import { FullScreenLoader } from "@/components/ui/FullScreenLoader";

interface ProtectedRouteProps {
  children: ReactNode;
  requireAuth?: boolean;
  userType?: "stylist" | "client";
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = true,
  userType,
  redirectTo,
}) => {
  const { user, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <FullScreenLoader 
        message="Authenticating..." 
        showProgress={false}
      />
    );
  }

  // Redirect to login if authentication is required but user is not authenticated
  if (requireAuth && !isAuthenticated) {
    return (
      <Navigate 
        to="/login" 
        state={{ from: location.pathname }} 
        replace 
      />
    );
  }

  // Redirect if user type doesn't match (e.g., stylist trying to access client-only page)
  if (userType && user?.userType !== userType) {
    const defaultRedirect = "/"; // Graceful fallback to home to avoid 404s
    return (
      <Navigate 
        to={redirectTo || defaultRedirect} 
        replace 
      />
    );
  }

  // Redirect authenticated users away from auth pages
  if (!requireAuth && isAuthenticated) {
    const defaultRedirect = "/"; // Send authenticated users to home by default
    return (
      <Navigate 
        to={redirectTo || defaultRedirect} 
        replace 
      />
    );
  }

  return <>{children}</>;
};








