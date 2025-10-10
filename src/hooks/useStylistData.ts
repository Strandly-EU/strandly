import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { StylistWithProfileData, simpleDirectusApi } from '@/lib/simple-directus-api';
import { unifiedDirectusApi } from '@/lib/unified-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

export const useStylistData = () => {
  const { user } = useUser();
  const { showError } = useToastSimple();
  const [stylistData, setStylistData] = useState<StylistWithProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const isFetchingRef = useRef(false);
  const hasFetchedRef = useRef(false);
  
  // Memoize the user ID to prevent unnecessary re-renders
  const userId = useMemo(() => user?.id, [user?.id]);
  
  console.log('🔍 useStylistData: Component render', {
    userId,
    hasStylistData: !!stylistData,
    isFetching: isFetchingRef.current,
    hasFetched: hasFetchedRef.current
  });

  const fetchStylistData = useCallback(async () => {
    if (!userId) {
      console.log('🔍 useStylistData: No userId, skipping fetch');
      setLoading(false);
      return;
    }

    // Prevent multiple simultaneous calls
    if (isFetchingRef.current) {
      console.log('🔍 useStylistData: Already fetching, skipping duplicate call');
      return;
    }

    // Prevent fetching if we already have data for this user
    if (hasFetchedRef.current && stylistData) {
      console.log('🔍 useStylistData: Already fetched data for this user, skipping');
      return;
    }

    isFetchingRef.current = true;
    console.log('🔍 useStylistData: Starting fetch for userId:', userId);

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
        profileUser = newUser;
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
        hasFetchedRef.current = true;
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
          hasFetchedRef.current = true;
        } else {
          // Fallback: create a basic stylist data structure
          console.log('⚠️ useStylistData: Using fallback stylist data structure');
          setStylistData({
            stylist: newStylistProfile,
            profile: profileUser
          });
          hasFetchedRef.current = true;
        }
      }
    } catch (error) {
      console.error('❌ useStylistData: Error fetching/creating stylist data:', error);
      showError("Failed to load or create stylist profile");
      setStylistData(null);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [userId, user, showError, stylistData]); // Dependencies for useCallback

  useEffect(() => {
    // Only fetch if we have a user ID, we don't have data yet, and we're not already fetching
    if (userId && !stylistData && !isFetchingRef.current && !hasFetchedRef.current) {
      console.log('🔍 useStylistData: useEffect triggered, starting fetch');
      fetchStylistData();
    } else if (!userId) {
      setLoading(false);
    } else {
      console.log('🔍 useStylistData: useEffect triggered but conditions not met:', {
        hasUserId: !!userId,
        hasData: !!stylistData,
        isFetching: isFetchingRef.current,
        hasFetched: hasFetchedRef.current
      });
    }
  }, [userId, fetchStylistData]); // Depend on memoized user ID and fetch function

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
