import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useHybridAuth } from "@/contexts/HybridAuthContext";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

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
  const { user, isLoading, isAuthenticated } = useHybridAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner 
          size="lg" 
          text="Loading..." 
          centered={false}
        />
      </div>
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
    const defaultRedirect = user?.userType === "stylist" ? "/stylist/dashboard" : "/client/dashboard";
    return (
      <Navigate 
        to={redirectTo || defaultRedirect} 
        replace 
      />
    );
  }

  // Redirect authenticated users away from auth pages
  if (!requireAuth && isAuthenticated) {
    const defaultRedirect = user?.userType === "stylist" ? "/stylist/dashboard" : "/client/dashboard";
    return (
      <Navigate 
        to={redirectTo || defaultRedirect} 
        replace 
      />
    );
  }

  return <>{children}</>;
};




