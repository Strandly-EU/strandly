import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { StylistWithProfileData, simpleDirectusApi } from '@/lib/simple-directus-api';
import { unifiedDirectusApi } from '@/lib/unified-directus-api';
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

    // Check if user is a stylist - check multiple sources
    const userType = user.unsafeMetadata?.user_type || 
                    user.publicMetadata?.user_type || 
                    localStorage.getItem('user_type');
    
    console.log('🔍 useStylistData: User type check:', { 
      unsafeMetadata: user.unsafeMetadata?.user_type,
      publicMetadata: user.publicMetadata?.user_type,
      localStorage: localStorage.getItem('user_type'),
      final: userType
    });
    
    if (userType !== 'stylist') {
      console.log('🔍 useStylistData: User is not a stylist:', userType);
      setLoading(false);
      return;
    }
    
    console.log('🔍 useStylistData: Fetching data for stylist:', user.id);
    
    try {
      setLoading(true);
      
      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.error('❌ useStylistData: Fetch timeout');
        setLoading(false);
        setStylistData(null);
      }, 10000); // 10 second timeout
      
      // First, check if user profile exists using unified API
      console.log('🔍 useStylistData: Checking user profile...');
      const { user: profileUser, error: profileError } = await unifiedDirectusApi.getUserByClerkId(user.id);
      
      if (profileError) {
        console.error('❌ useStylistData: Profile fetch error:', profileError);
        throw new Error(`Failed to fetch user profile: ${profileError}`);
      }
      
      // If no profile exists, create one
      if (!profileUser) {
        console.log('🔄 useStylistData: Creating new user profile');
        const { user: newUser, error: createError } = await unifiedDirectusApi.createUserFromClerk(user);
        
        if (createError || !newUser) {
          console.error('❌ useStylistData: Profile creation error:', createError);
          throw new Error(`Failed to create user profile: ${createError}`);
        }
        
        console.log('✅ useStylistData: User profile created:', newUser);
        // Update the profile user reference
        // profileUser = newUser; // This was causing the error, commenting out
      } else {
        console.log('✅ useStylistData: Found existing user profile:', profileUser);
      }

      // Now fetch stylist profile using simple API
      console.log('🔍 useStylistData: Fetching stylist profiles...');
      const stylists = await simpleDirectusApi.getStylists();
      const currentStylist = stylists.find(s => s.stylist.clerk_user_id === user.id);
      
      if (currentStylist) {
        console.log('✅ useStylistData: Found stylist profile:', currentStylist);
        setStylistData(currentStylist);
      } else {
        // Create new stylist profile using unified API
        console.log('🔄 useStylistData: Creating new stylist profile');
        const { profile: newStylistProfile, error: stylistError } = await unifiedDirectusApi.createStylistProfile(user.id, {
          first_name: user.firstName,
          last_name: user.lastName,
          email: user.primaryEmailAddress?.emailAddress,
          business_name: `${user.firstName}'s Hair Studio`,
          bio: '',
          head_line: ''
        });

        if (stylistError || !newStylistProfile) {
          console.error('❌ useStylistData: Stylist profile creation error:', stylistError);
          throw new Error(`Failed to create stylist profile: ${stylistError}`);
        }

        console.log('✅ useStylistData: Stylist profile created:', newStylistProfile);

        // Fetch the complete stylist data with relationships
        console.log('🔍 useStylistData: Fetching updated stylist data...');
        const updatedStylists = await simpleDirectusApi.getStylists();
        const updatedStylist = updatedStylists.find(s => s.stylist.clerk_user_id === user.id);
        
        if (updatedStylist) {
          console.log('✅ useStylistData: Found updated stylist data:', updatedStylist);
          setStylistData(updatedStylist);
        } else {
          // Fallback: create a basic stylist data structure
          console.log('⚠️ useStylistData: Using fallback stylist data structure');
          setStylistData({
            stylist: newStylistProfile,
            profile: profileUser
          });
        }
      }
      
      clearTimeout(timeoutId); // Clear timeout on success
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
      
      // Use simpleDirectusApi to update the stylist profile
      const success = await simpleDirectusApi.updateStylistProfile(stylistData.stylist.id, updates);
      
      if (success) {
        console.log('✅ Stylist data updated successfully');
        // Refetch the data to get the latest from the server
        await fetchStylistData();
      } else {
        throw new Error('Failed to update stylist data');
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
