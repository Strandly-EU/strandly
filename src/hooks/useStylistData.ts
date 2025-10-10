import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { StylistWithProfileData } from '@/lib/simple-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

export const useStylistData = () => {
  const { user } = useUser();
  const { showError } = useToastSimple();
  const [stylistData, setStylistData] = useState<StylistWithProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStylistData = async () => {
    if (!user) {
      console.log('🔍 useStylistData: No user, skipping fetch');
      setLoading(false);
      return;
    }

    // Check if user is a stylist
    const userType = user.unsafeMetadata?.user_type;
    if (userType !== 'stylist') {
      console.log('🔍 useStylistData: User is not a stylist:', userType);
      setLoading(false);
      return;
    }
    
    console.log('🔍 useStylistData: Fetching data for stylist:', user.id);
    
    try {
      setLoading(true);
      
      // First, check if user profile exists
      const profileUrl = `${import.meta.env.VITE_DIRECTUS_URL}/items/user_profiles?filter[clerk_user_id][_eq]=${user.id}`;
      const profileResponse = await fetch(profileUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });

      if (!profileResponse.ok) {
        throw new Error('Failed to fetch user profile');
      }

      const profileData = await profileResponse.json();
      
      // If no profile exists, create one
      if (!profileData.data || profileData.data.length === 0) {
        console.log('🔄 useStylistData: Creating new user profile');
        const createProfileResponse = await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/user_profiles`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            clerk_user_id: user.id,
            email: user.primaryEmailAddress?.emailAddress,
            first_name: user.firstName,
            last_name: user.lastName,
            user_type: 'stylist',
            status: 'active'
          })
        });

        if (!createProfileResponse.ok) {
          throw new Error('Failed to create user profile');
        }
      }

      // Now fetch or create stylist profile
      const stylistUrl = `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${user.id}&fields=*,user_id.*,cover_image.*,portfolio.*`;
      const stylistResponse = await fetch(stylistUrl, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (!stylistResponse.ok) {
        throw new Error('Failed to fetch stylist profile');
      }

      const stylistData = await stylistResponse.json();
      
      if (stylistData.data && stylistData.data.length > 0) {
        const stylist = stylistData.data[0];
        console.log('✅ useStylistData: Found stylist profile:', stylist);
        setStylistData({
          stylist: stylist,
          profile: stylist.user_id || profileData.data[0]
        });
      } else {
        // Create new stylist profile
        console.log('🔄 useStylistData: Creating new stylist profile');
        const createStylistResponse = await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_profiles`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            clerk_user_id: user.id,
            business_name: `${user.firstName}'s Hair Studio`,
            status: 'draft',
            is_online: false,
            ratings: 0,
            total_bookings: 0,
            total_revenue: 0,
            user_id: profileData.data[0].id
          })
        });

        if (!createStylistResponse.ok) {
          throw new Error('Failed to create stylist profile');
        }

        const newStylistData = await createStylistResponse.json();
        setStylistData({
          stylist: newStylistData.data,
          profile: profileData.data[0]
        });
      }
    } catch (error) {
      console.error('❌ useStylistData: Error fetching/creating stylist data:', error);
      showError("Failed to load or create stylist profile");
      setStylistData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStylistData();
  }, [user]);

  const updateStylistData = async (updates: Partial<any>) => {
    if (!stylistData?.stylist.id) {
      console.error('No stylist ID available for update');
      return;
    }

    try {
      console.log('🔄 Updating stylist data:', updates);
      
      const response = await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_profiles/${stylistData.stylist.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (response.ok) {
        console.log('✅ Stylist data updated successfully');
        // Refetch the data to get the latest from the server
        await fetchStylistData();
      } else {
        const errorText = await response.text();
        console.error('❌ Failed to update stylist data:', response.status, errorText);
        throw new Error(`Failed to update stylist data: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('❌ Error updating stylist data:', error);
      showError("Failed to update stylist data");
      throw error;
    }
  };

  return {
    stylistData,
    loading,
    refetch: fetchStylistData,
    updateStylistData
  };
};
