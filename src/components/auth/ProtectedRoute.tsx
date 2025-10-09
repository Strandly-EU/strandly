import { useUser } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";

export const ProtectedRoute = ({ children, userType }: { children: JSX.Element; userType?: string }) => {
  const { isSignedIn, user, isLoaded } = useUser();
  const currentType = user?.unsafeMetadata?.userType || user?.publicMetadata?.userType as string | undefined;

  console.log('🔒 ProtectedRoute check:');
  console.log('  - isSignedIn:', isSignedIn);
  console.log('  - currentType:', currentType);
  console.log('  - required userType:', userType);
  console.log('  - unsafeMetadata:', user?.unsafeMetadata);
  console.log('  - publicMetadata:', user?.publicMetadata);
  console.log('  - user object:', user);

  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  if (!isSignedIn) {
    console.log('❌ User not signed in, redirecting to login');
    return <Navigate to="/login" replace />;
  }

  if (userType && currentType && currentType !== userType) {
    console.log(`❌ User type mismatch: expected ${userType}, got ${currentType}, redirecting to home`);
    return <Navigate to="/" replace />;
  }
  
  // If userType is required but currentType is undefined/null, allow access but log warning
  if (userType && !currentType) {
    console.log(`⚠️ User type not set in metadata, but allowing access to ${userType} route`);
  }

  console.log('✅ ProtectedRoute access granted');
  return children;
};