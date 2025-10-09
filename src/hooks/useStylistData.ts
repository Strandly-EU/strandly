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
      return;
    }
    
    console.log('🔍 useStylistData: Fetching data for user:', user.id);
    
    try {
      setLoading(true);
      // Find stylist profile by clerk_user_id with all fields
      const url = `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_profiles?filter[clerk_user_id][_eq]=${user.id}&fields=*,user_id.*,cover_image.*,portfolio.*`;
      console.log('🔍 useStylistData: Fetching from URL:', url);
      
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      });
      
      console.log('🔍 useStylistData: Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('🔍 useStylistData: Response data:', data);
        
        if (data.data && data.data.length > 0) {
          const stylist = data.data[0];
          console.log('✅ useStylistData: Found stylist profile:', stylist);
          setStylistData({
            stylist: stylist,
            profile: stylist.user_id
          });
        } else {
          console.log('❌ useStylistData: No stylist profile found for user:', user.id);
          setStylistData(null);
        }
      } else {
        const errorText = await response.text();
        console.error('❌ useStylistData: API error:', response.status, errorText);
        throw new Error(`Failed to fetch stylist data: ${response.status} ${errorText}`);
      }
    } catch (error) {
      console.error('❌ useStylistData: Error fetching stylist data:', error);
      showError("Failed to load stylist data");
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
