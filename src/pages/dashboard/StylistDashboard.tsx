import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  User, 
  Calendar, 
  Star, 
  Settings, 
  Eye,
  Phone,
  Clock,
  Globe,
  Edit,
  Save,
  X,
  DollarSign,
  LogOut,
  UserCircle,
  Loader2
} from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUser, useClerk } from '@clerk/clerk-react';
import { useStylistAuth } from '@/contexts/StylistAuthContext';
import { useAuthStateLock } from '@/hooks/useAuthStateLock';
import { useUserTypeDetection } from '@/hooks/useUserTypeDetection';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
// import { ProfileManagement } from '@/components/dashboard/ProfileManagement';
import ServiceManagement from '@/components/dashboard/ServiceManagement';
import BookingManagement from '@/components/dashboard/BookingManagement';
import ReviewsManagement from '@/components/dashboard/ReviewsManagement';
import AccountSettings from '@/components/dashboard/AccountSettings';
import { ProfilePhotoUpload } from '@/components/dashboard/ProfilePhotoUpload';
import { ProfileCompletionBanner } from '@/components/dashboard/ProfileCompletionBanner';
import { PortfolioImageUpload } from '@/components/dashboard/PortfolioImageUpload';
import { ImageUpload } from '@/components/dashboard/ImageUpload';


const StylistDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: clerkUser } = useUser();
  const { signOut, openUserProfile, loaded: clerkLoaded } = useClerk();
  const { user: stylistUser, isLoading: isStylistAuthLoading } = useStylistAuth();
  const { stylistData, loading, updateStylistData, refetch } = useStylistData();
  const { showSuccess, showError } = useToastSimple();
  const { canPerformAction, recordAction, isAuthStateLocked } = useAuthStateLock();
  const { userType, isLoading: isUserTypeLoading } = useUserTypeDetection();
  const [activeTab, setActiveTab] = useState('business');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    business_name: '',
    headline: '',
    bio: '',
    phone_number: '',
    social_instagram: '',
    social_website: '',
    business_hours: {
      monday: { open: '08:00', close: '17:00', closed: false },
      tuesday: { open: '08:00', close: '17:00', closed: false },
      wednesday: { open: '08:00', close: '17:00', closed: false },
      thursday: { open: '08:00', close: '17:00', closed: false },
      friday: { open: '08:00', close: '17:00', closed: false },
      saturday: { open: '08:00', close: '17:00', closed: true },
      sunday: { open: '08:00', close: '17:00', closed: true }
    }
  });
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const [isUpdatingOnline, setIsUpdatingOnline] = useState(false);
  const [isOpeningProfile, setIsOpeningProfile] = useState(false);
  const [portfolioImages, setPortfolioImages] = useState<any[]>([]);
  const [coverImage, setCoverImage] = useState<string | null>(null);

  // Initialize portfolio images and cover image from stylist data
  useEffect(() => {
    console.log('🔍 Dashboard: stylistData changed:', {
      hasStylistData: !!stylistData,
      hasStylist: !!stylistData?.stylist,
      hasPortfolio: !!stylistData?.stylist?.portfolio,
      portfolioLength: stylistData?.stylist?.portfolio?.length || 0,
      portfolioData: stylistData?.stylist?.portfolio,
      hasCoverImage: !!stylistData?.stylist?.cover_image,
      coverImage: stylistData?.stylist?.cover_image,
      loading: loading
    });
    
    if (stylistData?.stylist?.portfolio && Array.isArray(stylistData.stylist.portfolio)) {
      console.log('🖼️ Loading portfolio images from stylist data:', stylistData.stylist.portfolio.length);
      console.log('🖼️ Portfolio images data:', stylistData.stylist.portfolio);
      setPortfolioImages(stylistData.stylist.portfolio);
    } else {
      console.log('🖼️ No portfolio images found in stylist data, clearing local state');
      // Clear portfolio images if no stylist data
      setPortfolioImages([]);
    }

    // Initialize cover image
    if (stylistData?.stylist?.cover_image) {
      console.log('🖼️ Loading cover image from stylist data:', stylistData.stylist.cover_image);
      const coverImageUrl = typeof stylistData.stylist.cover_image === 'string' 
        ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${stylistData.stylist.cover_image}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
        : `${import.meta.env.VITE_DIRECTUS_URL}/assets/${(stylistData.stylist.cover_image as any)?.directus_files_id || (stylistData.stylist.cover_image as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`;
      setCoverImage(coverImageUrl);
    } else {
      console.log('🖼️ No cover image found in stylist data, clearing local state');
      setCoverImage(null);
    }
  }, [stylistData, loading]);

  const handleExplore = () => {
    navigate('/search');
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showSuccess('Signed out successfully!');
    } catch (error) {
      console.error('Failed to sign out:', error);
      showError('Failed to sign out. Please try again.');
    }
  };

  const handleOpenClerkProfile = async () => {
    setIsOpeningProfile(true);
    try {
      // Open Clerk's native user profile modal
      await openUserProfile({
        appearance: {
          variables: {
            colorPrimary: '#6B3F1D',
            colorBackground: '#e7cfb1',
            colorText: '#1a0f0a',
          }
        }
      });
    } catch (error) {
      console.error('Failed to open Clerk profile:', error);
      showError('Failed to open profile settings. Please try again.');
    } finally {
      setIsOpeningProfile(false);
    }
  };

  const handleGoToAccountSettings = () => {
    setActiveTab('account');
  };

  const handlePhotoUpdate = async (imageUrl: string | null) => {
    setIsUpdatingPhoto(true);
    try {
      console.log('🔄 Updating profile photo:', imageUrl);
      
      // Update the local state immediately for better UX
      if (stylistData) {
        updateStylistData({
          stylist: {
            cover_image: imageUrl
          }
        });
      }
      
      showSuccess('Profile photo updated successfully!');
    } catch (error) {
      console.error('❌ Failed to update profile photo:', error);
      showError('Failed to update profile photo. Please try again.');
    } finally {
      setIsUpdatingPhoto(false);
    }
  };

  const handleOnlineToggle = async (isOnline: boolean) => {
    setIsUpdatingOnline(true);
    try {
      if (updateStylistData) {
        await updateStylistData({
          stylist: {
            is_online: isOnline
          }
        });
      }
      showSuccess(`You are now ${isOnline ? 'online' : 'offline'}!`);
    } catch (error) {
      console.error('Failed to update online status:', error);
      showError('Failed to update online status. Please try again.');
    } finally {
      setIsUpdatingOnline(false);
    }
  };

  const handlePortfolioImagesUpdate = (images: any[]) => {
    setPortfolioImages(images);
    // Also update the stylist data if available
    if (updateStylistData) {
      updateStylistData({
        stylist: {
          portfolio: images
        }
      });
    }
  };

  const handleCoverImageUpdate = (imageUrl: string | null) => {
    setCoverImage(imageUrl);
    // Also update the stylist data if available
    if (updateStylistData) {
      updateStylistData({
        stylist: {
          cover_image: imageUrl
        }
      });
    }
  };

  const handleEdit = () => {
    if (mockStylistData?.stylist) {
      // Parse existing business hours or use defaults
      let businessHours = {
        monday: { open: '08:00', close: '17:00', closed: false },
        tuesday: { open: '08:00', close: '17:00', closed: false },
        wednesday: { open: '08:00', close: '17:00', closed: false },
        thursday: { open: '08:00', close: '17:00', closed: false },
        friday: { open: '08:00', close: '17:00', closed: false },
        saturday: { open: '08:00', close: '17:00', closed: true },
        sunday: { open: '08:00', close: '17:00', closed: true }
      };

      if (mockStylistData.stylist.availability) {
        try {
          const parsed = typeof mockStylistData.stylist.availability === 'string' 
            ? JSON.parse(mockStylistData.stylist.availability) 
            : mockStylistData.stylist.availability;
          businessHours = { ...businessHours, ...parsed };
        } catch (e) {
          console.log('Using default business hours');
        }
      }

          setEditData({
            business_name: mockStylistData.stylist.business_name || '',
            headline: mockStylistData.stylist.headline || '',
            bio: mockStylistData.stylist.bio || '',
            phone_number: mockStylistData.profile?.phone_number || '',
            social_instagram: mockStylistData.stylist.social_instagram || '',
            social_website: mockStylistData.stylist.social_website || '',
            business_hours: businessHours
          });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (mockStylistData?.stylist) {
      try {
        setIsSaving(true);
            console.log('💾 Saving stylist data...', {
              business_name: editData.business_name,
              headline: editData.headline,
              bio: editData.bio,
              phone_number: editData.phone_number,
              social_instagram: editData.social_instagram,
              social_website: editData.social_website,
              availability: editData.business_hours
            });
            
            // Update the stylist data
            await updateStylistData({
              business_name: editData.business_name,
              headline: editData.headline,
              bio: editData.bio,
              social_instagram: editData.social_instagram,
              social_website: editData.social_website,
              availability: editData.business_hours
            });

            // Update the profile data (phone_number)
            if (mockStylistData.profile && editData.phone_number !== mockStylistData.profile.phone_number) {
              await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/profiles/${mockStylistData.profile.id}`, {
                method: 'PATCH',
                headers: {
                  'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  phone_number: editData.phone_number
                }),
              });
            }
        
        console.log('✅ Stylist data saved successfully');
        showSuccess('Business information updated successfully!');
        setIsEditing(false);
      } catch (error) {
        console.error('❌ Failed to update stylist data:', error);
        showError('Failed to save changes. Please try again.');
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };


  const handleBusinessHoursChange = (day: string, field: string, value: any) => {
    setEditData(prev => ({
      ...prev,
      business_hours: {
        ...prev.business_hours,
        [day]: {
          ...prev.business_hours[day as keyof typeof prev.business_hours],
          [field]: value
        }
      }
    }));
  };

  // Enhanced redirect logic with better user type detection
  useEffect(() => {
    // Only check in production and if we don't have a stylist user
    if (!stylistUser && import.meta.env.PROD) {
      console.log('🔍 StylistDashboard: Checking user authentication and type...');
      
      // Check if auth state is locked to prevent infinite loops
      if (isAuthStateLocked()) {
        console.warn('🔒 StylistDashboard: Auth state is locked, allowing access to prevent infinite loop');
        return; // Allow access to prevent infinite loop
      }

      // Check for stylist onboarding data as strong indicator
      const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
      const userType = localStorage.getItem('user_type');
      
      if (stylistOnboardingData || userType === 'stylist') {
        console.log('✅ StylistDashboard: Found stylist indicators, allowing access');
        return; // Allow access based on stored data
      }

      // Check if user is authenticated with Clerk but not recognized as stylist
      if (clerkUser && clerkLoaded) {
        console.log('🔍 StylistDashboard: User is authenticated with Clerk but not recognized as stylist');
        
        // Try to set user type based on current route
        if (canPerformAction('setUserType')) {
          recordAction('setUserType');
          // Set user type in Clerk metadata
          clerkUser.update({
            unsafeMetadata: {
              ...clerkUser.unsafeMetadata,
              userType: 'stylist'
            }
          }).then(() => {
            console.log('✅ StylistDashboard: User type set to stylist in Clerk metadata');
            // Set in localStorage as backup
            localStorage.setItem('user_type', 'stylist');
          }).catch((error) => {
            console.warn('⚠️ StylistDashboard: Failed to set user type in Clerk metadata:', error);
          });
          
          // Allow access while user type is being set
          return;
        }
      }

      // Only redirect if we can perform the action and no stylist indicators found
      if (canPerformAction('redirectToSignIn')) {
        console.log('🚫 StylistDashboard: No stylist indicators found, redirecting to sign-in');
        recordAction('redirectToSignIn');
        navigate('/stylist/sign-in', { replace: true });
      } else {
        console.warn('🔒 StylistDashboard: Redirect blocked by auth state lock');
        // Allow access to prevent infinite loop
      }
    }
  }, [stylistUser, clerkUser, clerkLoaded, navigate, isAuthStateLocked, canPerformAction, recordAction]);

  // Show loading state while checking authentication
  if (!stylistUser && import.meta.env.PROD) {
    // Check if user has stylist onboarding data as fallback
    const stylistOnboardingData = localStorage.getItem('stylistOnboardingData');
    const userType = localStorage.getItem('user_type');
    
    if (stylistOnboardingData || userType === 'stylist') {
      console.log('🔍 StylistDashboard: Found stylist indicators, allowing access as fallback');
      // Allow access even if not recognized as stylist
    } else if (clerkUser && clerkLoaded) {
      // User is authenticated with Clerk, allow access
      console.log('🔍 StylistDashboard: User is authenticated with Clerk, allowing access');
    } else {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Checking authentication...</p>
          </div>
        </div>
      );
    }
  }

  // Development mode: show test data if no user
  const isDevelopmentMode = !stylistUser && import.meta.env.DEV;

  // Initialize stylist data if not already done
  useEffect(() => {
    if (clerkUser?.id && !stylistData) {
      console.log('🔄 Initializing stylist data for Clerk user:', clerkUser.id);
      // Force refresh of stylist data - removed window.location.reload() to prevent app glitching
      // The useStylistData hook will handle data fetching automatically
    }
  }, [clerkUser?.id, stylistData]);

  if ((loading || isStylistAuthLoading) && !isDevelopmentMode) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Early returns for different states
  if (isUserTypeLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-strandly-brown mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (userType === 'client' && !stylistData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-display text-foreground">
              Switch to Stylist Mode
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              You're currently logged in as a client. To access the stylist dashboard, you need to switch to stylist mode.
            </p>
            <div className="space-y-3">
              <Button 
                onClick={() => navigate('/onboarding/stylist/personal')}
                variant="hero"
                size="lg"
                className="w-full"
              >
                Become a Stylist
              </Button>
              <Button 
                onClick={() => navigate('/discovery')}
                variant="outline"
                size="lg"
                className="w-full"
              >
                Go to Client Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stylistData && userType === 'stylist') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-display text-foreground">
              Profile Not Found
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              We couldn't find your stylist profile. Please complete your onboarding.
            </p>
            <Button 
              onClick={() => navigate('/onboarding/stylist/personal')}
              variant="hero"
              size="lg"
              className="w-full"
            >
              Complete Setup
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Development mode: create mock data with realistic empty states for new users
  const mockStylistData = isDevelopmentMode ? {
    stylist: {
      id: 1,
      user_id: 1,
      clerk_user_id: 'dev-clerk-1',
      business_name: undefined, // New user - no business name yet
      headline: undefined, // New user - no headline yet
      bio: undefined, // New user - no bio yet
      phone_number: undefined, // New user - no phone yet
      social_instagram: undefined, // New user - no social media yet
      social_website: undefined, // New user - no website yet
      cover_image: undefined, // New user - no cover image yet
      portfolio: [], // New user - empty portfolio
      ratings: 0, // New user - no ratings yet
      total_revenue: 0, // New user - no revenue yet
      total_bookings: 0, // New user - no bookings yet
      total_reviews: 0, // New user - no reviews yet
      status: 'draft' as const, // New user - profile not published yet
      is_verified: false, // New user - not verified yet
      is_featured: false, // New user - not featured yet
      is_online: false, // New user - not online yet
      years_experience: 0, // New user - no experience entered yet
      specialities: [], // New user - no specialties yet
      badges: [], // New user - no badges yet
      account_type: 'business' as const,
      availability: undefined, // New user - no availability set yet
      location_address: undefined, // New user - no address yet
      location_latitude: undefined, // New user - no location yet
      location_longitude: undefined, // New user - no location yet
      price_range: undefined, // New user - no price range set yet
      languages: [], // New user - no languages set yet
      certifications: [], // New user - no certifications yet
      response_time: undefined, // New user - no response time set yet
      last_active: undefined // New user - never been active yet
    },
    profile: {
      id: 'dev-profile-1',
      user_id: '1',
      first_name: 'Test',
      last_name: 'Stylist',
      email: 'test@stylist.com',
      phone_number: undefined, // New user - no phone yet
      date_created: new Date().toISOString(),
      date_of_birth: undefined, // New user - no DOB yet
      preferred_language: 'en', // Default to English
      timezone: 'Europe/Berlin', // Default timezone
      avatar: undefined, // New user - no avatar yet
      last_login: undefined // New user - never logged in yet
    }
  } : stylistData;

  // Helper function to check if a field has meaningful data
  const hasData = (value: any): boolean => {
    if (value === null || value === undefined) return false;
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === 'object') return Object.keys(value).length > 0;
    return true;
  };

  // Helper function to get display value or empty state message
  // const getDisplayValue = (value: any, emptyMessage: string): string => {
  //   return hasData(value) ? value : emptyMessage;
  // };

  // Ensure mockStylistData is never null
  if (!mockStylistData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Loading stylist data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-strandly-brown/30 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo/Brand */}
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-display font-bold text-foreground">
                Strandly
              </h1>
              <div className="rounded-full border border-primary/30 px-3 py-1 hidden sm:inline-flex items-center">
                <Badge variant="secondary" className="bg-transparent border-0 px-0 py-0 shadow-none">
                  Dashboard
                </Badge>
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center space-x-4">
              <Button
                onClick={handleExplore}
                variant="hero-outline"
                size="sm"
                className="hidden sm:inline-flex"
              >
                <Eye className="w-4 h-4 mr-2" />
                Explore
              </Button>
              
              {/* Mobile Menu Button */}
              <Button
                onClick={handleExplore}
                variant="hero-outline"
                size="sm"
                className="sm:hidden"
              >
                <Eye className="w-4 h-4" />
              </Button>

              {/* User Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 rounded-full bg-strandly-brown hover:bg-strandly-brown/90"
                  >
                    <div className="flex items-center justify-center">
                      {clerkUser?.imageUrl ? (
                        <img
                          src={clerkUser.imageUrl}
                          alt={clerkUser.fullName || 'User'}
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                          <span className="text-white text-sm font-semibold">
                            {clerkUser?.firstName?.charAt(0) || clerkUser?.emailAddresses?.[0]?.emailAddress?.charAt(0) || 'U'}
                          </span>
                        </div>
                      )}
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56 bg-background border-strandly-brown/30 shadow-warm" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-foreground">
                        {clerkUser?.fullName || 'User'}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {clerkUser?.primaryEmailAddress?.emailAddress || 'No email'}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-strandly-brown/20" />
                  <DropdownMenuItem 
                    onClick={handleOpenClerkProfile}
                    disabled={isOpeningProfile}
                    className="cursor-pointer hover:bg-strandly-brown/10 disabled:opacity-50"
                  >
                    {isOpeningProfile ? (
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    ) : (
                      <Settings className="mr-2 h-4 w-4" />
                    )}
                    <span>{isOpeningProfile ? 'Opening...' : 'Manage account'}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={handleGoToAccountSettings}
                    className="cursor-pointer hover:bg-strandly-brown/10"
                  >
                    <UserCircle className="mr-2 h-4 w-4" />
                    <span>Account settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-strandly-brown/20" />
                  <DropdownMenuItem 
                    onClick={handleSignOut}
                    className="cursor-pointer hover:bg-red-50 text-red-600 focus:text-red-600"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 sm:pb-8">
        {/* Profile Completion Banner */}
        {!isDevelopmentMode && mockStylistData && (
          <ProfileCompletionBanner 
            onEdit={(section) => {
              // Navigate to the appropriate section for editing
              if (section === 'phone_number') {
                setActiveTab('business');
                setIsEditing(true);
              } else if (section === 'social_instagram' || section === 'social_website') {
                setActiveTab('business');
                setIsEditing(true);
              } else if (section === 'availability') {
                setActiveTab('business');
                setIsEditing(true);
              } else if (section === 'cover_image' || section === 'portfolio') {
                // These are handled by the ProfilePhotoUpload component
                return;
              } else {
                setActiveTab('business');
                setIsEditing(true);
              }
            }}
          />
        )}

        {/* Profile Summary Section */}
        <div className="mb-8">
          <ProfilePhotoUpload
            currentImage={stylistData?.stylist?.cover_image 
              ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof stylistData.stylist.cover_image === 'string' ? stylistData.stylist.cover_image : (stylistData.stylist.cover_image as any)?.directus_files_id || (stylistData.stylist.cover_image as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
              : undefined}
            onImageUpdate={handlePhotoUpdate}
            isOnline={stylistData?.stylist?.is_online || false}
            onOnlineToggle={handleOnlineToggle}
            isUpdating={isUpdatingPhoto || isUpdatingOnline}
            userName={`${stylistData?.profile?.first_name || ''} ${stylistData?.profile?.last_name || ''}`.trim() || clerkUser?.fullName || 'Stylist Name'}
            userEmail={clerkUser?.primaryEmailAddress?.emailAddress || 'stylist@example.com'}
            userBio={stylistData?.stylist?.bio || ''}
          />
        </div>


        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Star className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Rating</p>
                  <p className="text-2xl font-bold text-foreground">
                    {hasData(mockStylistData.stylist.ratings) && mockStylistData.stylist.ratings > 0 
                      ? mockStylistData.stylist.ratings.toFixed(1)
                      : 'N/A'
                    }
                  </p>
                  {!hasData(mockStylistData.stylist.ratings) || mockStylistData.stylist.ratings === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">Complete bookings to get rated</p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <DollarSign className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold text-foreground">
                    {hasData(mockStylistData.stylist.total_revenue) && (mockStylistData.stylist.total_revenue || 0) > 0 
                      ? `€${mockStylistData.stylist.total_revenue}`
                      : '€0.00'
                    }
                  </p>
                  {!hasData(mockStylistData.stylist.total_revenue) || mockStylistData.stylist.total_revenue === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">Start booking to earn revenue</p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Bookings</p>
                  <p className="text-2xl font-bold text-foreground">
                    {mockStylistData.stylist.total_bookings || 0}
                  </p>
                  {!hasData(mockStylistData.stylist.total_bookings) || mockStylistData.stylist.total_bookings === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">Complete your profile to get bookings</p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>


        {/* Dashboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Desktop Tabs */}
          <TabsList className="hidden sm:grid w-full grid-cols-5 bg-strandly-brown border border-strandly-brown">
            <TabsTrigger value="business" className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              <User className="w-4 h-4" />
              <span>Business Info</span>
            </TabsTrigger>
            <TabsTrigger value="services" className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              <Settings className="w-4 h-4" />
              <span>Services</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              <Calendar className="w-4 h-4" />
              <span>Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              <Star className="w-4 h-4" />
              <span>Reviews</span>
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white">
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Mobile Bottom Navigation */}
          <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-strandly-brown border-t border-strandly-brown">
            <div className="grid grid-cols-5 h-16">
              <button
                onClick={() => setActiveTab('business')}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${
                  activeTab === 'business' 
                    ? 'bg-strandly-brown text-white' 
                    : 'text-white/70 hover:text-white hover:bg-strandly-brown/80'
                } transition-colors`}
              >
                <User className="w-5 h-5" />
                <span className="text-xs font-medium">Business</span>
              </button>
              <button
                onClick={() => setActiveTab('services')}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${
                  activeTab === 'services' 
                    ? 'bg-strandly-brown text-white' 
                    : 'text-white/70 hover:text-white hover:bg-strandly-brown/80'
                } transition-colors`}
              >
                <Settings className="w-5 h-5" />
                <span className="text-xs font-medium">Services</span>
              </button>
              <button
                onClick={() => setActiveTab('bookings')}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${
                  activeTab === 'bookings' 
                    ? 'bg-strandly-brown text-white' 
                    : 'text-white/70 hover:text-white hover:bg-strandly-brown/80'
                } transition-colors`}
              >
                <Calendar className="w-5 h-5" />
                <span className="text-xs font-medium">Bookings</span>
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${
                  activeTab === 'reviews' 
                    ? 'bg-strandly-brown text-white' 
                    : 'text-white/70 hover:text-white hover:bg-strandly-brown/80'
                } transition-colors`}
              >
                <Star className="w-5 h-5" />
                <span className="text-xs font-medium">Reviews</span>
              </button>
              <button
                onClick={() => setActiveTab('account')}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${
                  activeTab === 'account' 
                    ? 'bg-strandly-brown text-white' 
                    : 'text-white/70 hover:text-white hover:bg-strandly-brown/80'
                } transition-colors`}
              >
                <Settings className="w-5 h-5" />
                <span className="text-xs font-medium">Settings</span>
              </button>
            </div>
          </div>

          <TabsContent value="business" className="space-y-6">
            {/* Business Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-xl font-display text-foreground">Business Information</CardTitle>
                  {!isEditing ? (
                    <Button variant="outline" size="sm" onClick={handleEdit} className="flex items-center gap-2">
                      <Edit className="w-4 h-4" />
                      Edit
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving} className="flex items-center gap-2">
                        {isSaving ? (
                          <>
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="w-4 h-4" />
                            Save
                          </>
                        )}
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleCancel} className="flex items-center gap-2">
                        <X className="w-4 h-4" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Business Name</label>
                    {isEditing ? (
                      <Input
                        value={editData.business_name}
                        onChange={(e) => setEditData({...editData, business_name: e.target.value})}
                        placeholder="Enter your business name"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                        <p className="text-foreground font-medium">
                          {hasData(mockStylistData.stylist.business_name) ? (
                            mockStylistData.stylist.business_name
                          ) : (
                            <span className="text-muted-foreground italic flex items-center gap-2 opacity-75">
                              <User className="w-4 h-4" />
                              Add your business name to get started
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Headline</label>
                    {isEditing ? (
                      <Input
                        value={editData.headline}
                        onChange={(e) => setEditData({...editData, headline: e.target.value})}
                        placeholder="e.g., Professional Hair Stylist"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                        <p className="text-foreground font-medium">
                          {hasData(mockStylistData.stylist.headline) ? (
                            mockStylistData.stylist.headline
                          ) : (
                            <span className="text-muted-foreground italic flex items-center gap-2 opacity-75">
                              <Star className="w-4 h-4" />
                              Create a compelling headline to attract clients
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Bio</label>
                    {isEditing ? (
                      <Textarea
                        value={editData.bio}
                        onChange={(e) => setEditData({...editData, bio: e.target.value})}
                        placeholder="Tell us about yourself and your experience..."
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown min-h-[100px]"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20 min-h-[100px]">
                        <p className="text-foreground font-medium">
                          {hasData(mockStylistData.stylist.bio) ? (
                            mockStylistData.stylist.bio
                          ) : (
                            <span className="text-muted-foreground italic flex items-center gap-2 opacity-75">
                              <User className="w-4 h-4" />
                              Share your story and expertise with potential clients
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Status</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Profile Status</span>
                        <Badge variant={mockStylistData.stylist.status === 'published' ? 'default' : 'secondary'} className="text-sm">
                          {mockStylistData.stylist.status || 'draft'}
                        </Badge>
                      </div>
                      {mockStylistData.stylist.status !== 'published' && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Complete your profile to publish and start receiving bookings
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-xl font-display text-foreground">Profile Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Verification Status</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Verified</span>
                        <Badge variant={mockStylistData.stylist.is_verified ? 'default' : 'secondary'}>
                          {mockStylistData.stylist.is_verified ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                      {!mockStylistData.stylist.is_verified && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Complete verification to build trust with clients
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Featured Status</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Featured</span>
                        <Badge variant={mockStylistData.stylist.is_featured ? 'default' : 'secondary'}>
                          {mockStylistData.stylist.is_featured ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                      {!mockStylistData.stylist.is_featured && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Build your reputation to become featured
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Experience</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Years Experience</span>
                        {hasData(mockStylistData.stylist.years_experience) && (mockStylistData.stylist.years_experience || 0) > 0 ? (
                          <Badge variant="outline" className="text-sm">
                            {mockStylistData.stylist.years_experience} years
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground italic text-sm flex items-center gap-2 opacity-75">
                            <User className="w-4 h-4" />
                            Add your experience
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Specialties</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex flex-wrap gap-2">
                        {hasData(mockStylistData.stylist.specialities) ? (
                          (mockStylistData.stylist.specialities || []).map((specialty, index) => (
                            <Badge key={index} variant="outline" className="bg-accent/20 text-accent-foreground border-accent text-sm">
                              {specialty}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground italic text-sm flex items-center gap-2 opacity-75">
                            <Settings className="w-4 h-4" />
                            Add your hair specialties to showcase your expertise
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Badges</label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex flex-wrap gap-2">
                        {hasData(mockStylistData.stylist.badges) ? (
                          (mockStylistData.stylist.badges || []).map((badge, index) => (
                            <Badge key={index} variant="outline" className="bg-primary/20 text-primary-foreground border-primary text-sm">
                              {badge}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground italic text-sm flex items-center gap-2 opacity-75">
                            <Star className="w-4 h-4" />
                            Complete your profile to earn achievement badges
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display text-foreground">Contact Information</CardTitle>
                {!isEditing ? (
                  <Button variant="outline" size="sm" onClick={handleEdit} className="flex items-center gap-2">
                    <Edit className="w-4 h-4" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving} className="flex items-center gap-2">
                      {isSaving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          Save
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCancel} className="flex items-center gap-2">
                      <X className="w-4 h-4" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone Number
                  </label>
                  {isEditing ? (
                    <div className="space-y-2">
                      <Input
                        value={editData.phone_number}
                        onChange={(e) => setEditData({...editData, phone_number: e.target.value})}
                        placeholder="Enter your phone number"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                      <p className="text-xs text-muted-foreground">
                        This will be linked to WhatsApp Business for client communication
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      {mockStylistData.profile && hasData(mockStylistData.profile.phone_number) ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-foreground font-medium">{mockStylistData.profile.phone_number}</span>
                            <a 
                              href={`https://wa.me/${(mockStylistData.profile.phone_number || '').replace(/[^0-9]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-1 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                            >
                              <Phone className="w-4 h-4" />
                              WhatsApp
                            </a>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Click WhatsApp button to open business chat
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <Phone className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground italic flex items-center justify-center gap-2 opacity-75">
                            <Phone className="w-4 h-4" />
                            Add your phone number to enable WhatsApp Business
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Business Hours */}
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display text-foreground">Business Hours</CardTitle>
                {!isEditing ? (
                  <Button variant="outline" size="sm" onClick={handleEdit} className="flex items-center gap-2">
                    <Edit className="w-4 h-4" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleSave} 
                      disabled={isSaving}
                      className="flex items-center gap-2"
                    >
                      {isSaving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          Save
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCancel} className="flex items-center gap-2">
                      <X className="w-4 h-4" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Weekly Schedule
                  </label>
                  {isEditing ? (
                    <div className="space-y-3">
                      {Object.entries(editData.business_hours).map(([day, hours]) => (
                        <div key={day} className="flex items-center space-x-4 p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                          <div className="w-24">
                            <label className="block text-sm font-medium text-foreground capitalize">
                              {day}
                            </label>
                          </div>
                          <div className="flex items-center space-x-3">
                            <label className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                checked={!hours.closed}
                                onChange={(e) => handleBusinessHoursChange(day, 'closed', !e.target.checked)}
                                className="rounded border-strandly-brown/30"
                              />
                              <span className="text-sm text-foreground">Open</span>
                            </label>
                            {!hours.closed && (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="time"
                                  value={hours.open}
                                  onChange={(e) => handleBusinessHoursChange(day, 'open', e.target.value)}
                                  className="px-3 py-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none text-sm"
                                />
                                <span className="text-sm text-muted-foreground">to</span>
                                <input
                                  type="time"
                                  value={hours.close}
                                  onChange={(e) => handleBusinessHoursChange(day, 'close', e.target.value)}
                                  className="px-3 py-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none text-sm"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      {hasData(mockStylistData.stylist.availability) ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {Object.entries(
                              typeof mockStylistData.stylist.availability === 'string' 
                                ? JSON.parse(mockStylistData.stylist.availability) 
                                : mockStylistData.stylist.availability
                            ).map(([day, hours]: [string, any]) => (
                              <div key={day} className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10">
                                <span className="text-sm font-medium text-foreground capitalize">{day}</span>
                                <span className="text-sm text-muted-foreground">
                                  {hours.closed ? 'Closed' : `${hours.open} - ${hours.close}`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground italic flex items-center justify-center gap-2 opacity-75">
                            <Clock className="w-4 h-4" />
                            Set your business hours to let clients know when you're available
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Social Media */}
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display text-foreground">Social Media</CardTitle>
                {!isEditing ? (
                  <Button variant="outline" size="sm" onClick={handleEdit} className="flex items-center gap-2">
                    <Edit className="w-4 h-4" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving} className="flex items-center gap-2">
                      {isSaving ? (
                        <>
                          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" />
                          Save
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCancel} className="flex items-center gap-2">
                      <X className="w-4 h-4" />
                      Cancel
                    </Button>
                  </div>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Social Media Links
                  </label>
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-foreground">Instagram</label>
                        <Input
                          value={editData.social_instagram}
                          onChange={(e) => setEditData({...editData, social_instagram: e.target.value})}
                          placeholder="Instagram handle or URL"
                          className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-foreground">Website</label>
                        <Input
                          value={editData.social_website}
                          onChange={(e) => setEditData({...editData, social_website: e.target.value})}
                          placeholder="Website URL"
                          className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      {hasData(mockStylistData.stylist.social_instagram) || hasData(mockStylistData.stylist.social_website) ? (
                        <div className="space-y-3">
                          {hasData(mockStylistData.stylist.social_instagram) && (
                            <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                                  <span className="text-white text-sm font-bold">IG</span>
                                </div>
                                <span className="text-foreground font-medium">Instagram</span>
                              </div>
                              <a 
                                href={(mockStylistData.stylist.social_instagram || '').startsWith('http') ? mockStylistData.stylist.social_instagram : `https://instagram.com/${mockStylistData.stylist.social_instagram}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-sm"
                              >
                                {mockStylistData.stylist.social_instagram}
                              </a>
                            </div>
                          )}
                          {hasData(mockStylistData.stylist.social_website) && (
                            <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                  <Globe className="w-4 h-4 text-white" />
                                </div>
                                <span className="text-foreground font-medium">Website</span>
                              </div>
                              <a 
                                href={mockStylistData.stylist.social_website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-sm"
                              >
                                {mockStylistData.stylist.social_website}
                              </a>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <Globe className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground italic flex items-center justify-center gap-2 opacity-75">
                            <Globe className="w-4 h-4" />
                            Add your social media links to connect with clients
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Portfolio Images */}
            <PortfolioImageUpload
              currentImages={stylistData?.stylist?.portfolio || portfolioImages}
              onImagesUpdate={handlePortfolioImagesUpdate}
              isUpdating={isUpdatingPhoto}
            />

            {/* Debug Info - Temporary */}
            <div className="mt-4 p-4 bg-yellow-100 border border-yellow-300 rounded text-sm">
              <div className="flex justify-between items-start mb-2">
                <strong>Debug Info:</strong>
                <Button 
                  onClick={() => window.location.reload()} 
                  size="sm" 
                  variant="outline"
                  className="text-xs"
                >
                  Refresh Page
                </Button>
              </div>
              stylistData exists: {stylistData ? 'Yes' : 'No'}<br/>
              stylist exists: {stylistData?.stylist ? 'Yes' : 'No'}<br/>
              portfolio exists: {stylistData?.stylist?.portfolio ? 'Yes' : 'No'}<br/>
              portfolio length: {stylistData?.stylist?.portfolio?.length || 0}<br/>
              portfolioImages length: {portfolioImages.length}<br/>
              loading: {loading ? 'Yes' : 'No'}<br/>
              <details className="mt-2">
                <summary className="cursor-pointer">Portfolio data (click to expand)</summary>
                <pre className="mt-2 text-xs overflow-auto max-h-32">
                  {JSON.stringify(stylistData?.stylist?.portfolio, null, 2)}
                </pre>
              </details>
            </div>

            {/* Cover Image */}
            <ImageUpload
              currentImage={coverImage}
              onImageUpdate={handleCoverImageUpdate}
              isUpdating={isUpdatingPhoto}
              title="Cover Image"
              description="Add a professional cover image to make your profile stand out"
              placeholder="No Cover Image"
              icon={<User className="w-8 h-8 text-strandly-brown" />}
              imageType="cover"
            />
          </TabsContent>

          <TabsContent value="services" className="space-y-6">
            {stylistData ? (
              <ServiceManagement 
                stylistData={stylistData} 
                onUpdate={async () => {
                  // Refresh data without page reload to prevent app glitching
                  console.log('🔄 Service updated, refreshing data...');
                  await refetch();
                }} 
              />
            ) : (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
                  <p className="text-muted-foreground">Loading stylist data...</p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="bookings" className="space-y-6">
            <BookingManagement />
          </TabsContent>

          <TabsContent value="reviews" className="space-y-6">
            <ReviewsManagement />
          </TabsContent>

          <TabsContent value="account" className="space-y-6">
            <AccountSettings />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default StylistDashboard;
