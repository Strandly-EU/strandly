import { useUser } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";

export const ProtectedRoute = ({ children, userType }: { children: JSX.Element; userType?: string }) => {
  const { isSignedIn, user } = useUser();
  const currentType = user?.publicMetadata?.userType as string | undefined;

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  if (userType && currentType !== userType) {
    return <Navigate to="/" replace />;
  }

  return children;
};