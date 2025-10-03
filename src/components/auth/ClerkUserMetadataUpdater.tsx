import { useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';

export const ClerkUserMetadataUpdater = ({ children }: { children: React.ReactNode }) => {
  const { user } = useUser();

  useEffect(() => {
    // Simple check for user type in Clerk metadata
    if (user && !user.publicMetadata?.userType && !user.unsafeMetadata?.userType) {
      console.log("No user type found in Clerk metadata. User needs to complete onboarding.");
    }
  }, [user]);

  return <>{children}</>;
};