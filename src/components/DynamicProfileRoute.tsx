import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';
import { Navigate } from 'react-router-dom';
import EditClientProfile from '@/pages/EditClientProfile';
import EditStylistProfile from '@/pages/EditStylistProfile';
import { useUser as useClerkUser } from '@clerk/clerk-react';

export const DynamicProfileRoute = () => {
  const { user, isLoading } = useUnifiedAuth();
  const { user: clerkUser } = useClerkUser();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Derive user type robustly
  // eslint-disable-next-line no-console
  console.debug('[DynamicProfileRoute] User snapshot', { user, unifiedUserType: user.user_type, hasStylistProfile: !!user.stylistProfile, clerkUnsafeMetadata: clerkUser?.unsafeMetadata });
  const userType = user.user_type
    || (user.stylistProfile ? 'stylist' : undefined)
    || ((clerkUser?.unsafeMetadata as any)?.userType as 'stylist' | 'client' | undefined)
    || 'client';

  // Route to appropriate profile based on user type
  if (userType === 'stylist') {
    return <EditStylistProfile />;
  } else if (userType === 'client') {
    return <EditClientProfile />;
  } else {
    // If no user type is set, show a message and redirect to debug tool
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#e7cfb1]">
        <div className="max-w-md mx-auto p-8 bg-white rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-[#1a0f0a] mb-4">User Type Not Set</h2>
          <p className="text-[#1a0f0a]/80 mb-6">
            Your account doesn't have a user type set. Please use the debug tool to set your user type.
          </p>
          <div className="space-y-3">
            <a 
              href="/debug/force-user-type" 
              className="block w-full bg-[#6B3F1D] text-white text-center py-3 px-4 rounded-lg hover:bg-[#6B3F1D]/90 transition-colors"
            >
              Set User Type
            </a>
            <a 
              href="/" 
              className="block w-full bg-gray-200 text-gray-700 text-center py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Go Home
            </a>
          </div>
        </div>
      </div>
    );
  }
};
