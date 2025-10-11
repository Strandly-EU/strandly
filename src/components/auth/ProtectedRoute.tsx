import { useUser } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";

export const ProtectedRoute = ({ children, userType }: { children: JSX.Element; userType?: string }) => {
  const { isSignedIn, user, isLoaded } = useUser();
  const currentType = user?.unsafeMetadata?.userType || user?.publicMetadata?.userType as string | undefined;


  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  if (userType && currentType && currentType !== userType) {
    return <Navigate to="/" replace />;
  }
  
  // If userType is required but currentType is undefined/null, allow access
  return children;
};