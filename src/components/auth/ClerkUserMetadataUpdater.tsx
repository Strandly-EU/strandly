import { useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { createDirectus, rest, readItems } from '@directus/sdk';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

export const ClerkUserMetadataUpdater = ({ children }: { children: React.ReactNode }) => {
  const { user } = useUser();

  useEffect(() => {
    const updateUserMetadata = async () => {
      if (user && !user.publicMetadata.userType) {
        try {
          // @ts-ignore
          const users = await directus.request(readItems('users', {
            filter: { clerk_user_id: { _eq: user.id } },
            fields: ['role'],
          }));

          if (users.length > 0) {
            const userRecord = users[0];
            // @ts-ignore
            const userType = userRecord.role === 1 ? 'stylist' : 'client';
            await user.update({ publicMetadata: { userType } });
          }
        } catch (error) {
          console.error("Error updating user metadata:", error);
        }
      }
    };

    updateUserMetadata();
  }, [user]);

  return <>{children}</>;
};