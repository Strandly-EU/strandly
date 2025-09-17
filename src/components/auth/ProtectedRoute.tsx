import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";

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
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-cocoa-brown mx-auto" />
          <p className="font-body text-muted-foreground">Loading...</p>
        </div>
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


