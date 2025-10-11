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
  UserCircle
} from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUser, useClerk } from '@clerk/clerk-react';
import { useStylistAuth } from '@/contexts/StylistAuthContext';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
// import { ProfileManagement } from '@/components/dashboard/ProfileManagement';
import ServiceManagement from '@/components/dashboard/ServiceManagement';
import BookingManagement from '@/components/dashboard/BookingManagement';
import ReviewsManagement from '@/components/dashboard/ReviewsManagement';
import AccountSettings from '@/components/dashboard/AccountSettings';
import { ProfilePhotoUpload } from '@/components/dashboard/ProfilePhotoUpload';
import { ProfileCompletionBanner } from '@/components/dashboard/ProfileCompletionBanner';


const StylistDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: clerkUser } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const { user: stylistUser, isLoading: isStylistAuthLoading } = useStylistAuth();
  const { stylistData, loading, updateStylistData } = useStylistData();
  const { showSuccess, showError } = useToastSimple();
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
      if (updateStylistData) {
        await updateStylistData({
          stylist: {
            cover_image: imageUrl
          }
        });
      }
      showSuccess('Profile photo updated successfully!');
    } catch (error) {
      console.error('Failed to update profile photo:', error);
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
            phone_number: mockStylistData.profile.phone_number || '',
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
            if (editData.phone_number !== mockStylistData.profile.phone_number) {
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

  // Additional protection: ensure user is a stylist (allow in development mode)
  if (!stylistUser && import.meta.env.PROD) {
    console.log('🚫 StylistDashboard: User is not authenticated as stylist, redirecting to sign-in');
    navigate('/stylist/sign-in', { replace: true });
    return null;
  }

  // Development mode: show test data if no user
  const isDevelopmentMode = !stylistUser && import.meta.env.DEV;

  // Initialize stylist data if not already done
  useEffect(() => {
    if (clerkUser?.id && !stylistData) {
      console.log('🔄 Initializing stylist data for Clerk user:', clerkUser.id);
      // Force refresh of stylist data
      window.location.reload();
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

  if (!stylistData && !isDevelopmentMode) {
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

  // Development mode: create mock data
  const mockStylistData = isDevelopmentMode ? {
    stylist: {
      id: 1,
      user_id: 1,
      clerk_user_id: 'dev-clerk-1',
      business_name: 'Test Stylist Studio',
      headline: 'Professional Afro Hair Stylist',
      bio: 'Specializing in natural hair care and styling for over 5 years.',
      phone_number: '+1234567890',
      social_instagram: '@teststylist',
      social_website: 'https://teststylist.com',
      cover_image: undefined,
      portfolio: [],
      ratings: 4.8,
      total_revenue: 15000,
      total_bookings: 120,
      total_reviews: 25,
      status: 'published' as const,
      is_verified: true,
      is_featured: false,
      is_online: true,
      years_experience: 5,
      specialities: ['Natural Hair', 'Protective Styles', 'Color'],
      badges: ['Verified', 'Top Rated'],
      account_type: 'business' as const,
      availability: {
        monday: { open: '09:00', close: '17:00', closed: false },
        tuesday: { open: '09:00', close: '17:00', closed: false },
        wednesday: { open: '09:00', close: '17:00', closed: false },
        thursday: { open: '09:00', close: '17:00', closed: false },
        friday: { open: '09:00', close: '17:00', closed: false },
        saturday: { open: '10:00', close: '15:00', closed: false },
        sunday: { open: '10:00', close: '15:00', closed: true }
      }
    },
    profile: {
      id: 'dev-profile-1',
      user_id: '1',
      first_name: 'Test',
      last_name: 'Stylist',
      email: 'test@stylist.com',
      phone_number: '+1234567890',
      date_created: new Date().toISOString()
    }
  } : stylistData;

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
      <header className="bg-background border-b border-[#6B3F1D]/30 sticky top-0 z-50">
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
                    className="relative h-10 w-10 rounded-full bg-[#6B3F1D] hover:bg-[#6B3F1D]/90"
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
                <DropdownMenuContent className="w-56 bg-background border-[#6B3F1D]/30 shadow-warm" align="end" forceMount>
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
                  <DropdownMenuSeparator className="bg-[#6B3F1D]/20" />
                  <DropdownMenuItem 
                    onClick={handleOpenClerkProfile}
                    disabled={isOpeningProfile}
                    className="cursor-pointer hover:bg-[#6B3F1D]/10 disabled:opacity-50"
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
                    className="cursor-pointer hover:bg-[#6B3F1D]/10"
                  >
                    <UserCircle className="mr-2 h-4 w-4" />
                    <span>Account settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-[#6B3F1D]/20" />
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
            currentImage={mockStylistData.stylist.cover_image || undefined}
            onImageUpdate={handlePhotoUpdate}
            isOnline={mockStylistData.stylist.is_online}
            onOnlineToggle={handleOnlineToggle}
            isUpdating={isUpdatingPhoto || isUpdatingOnline}
          />
        </div>


        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Star className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Rating</p>
                  <p className="text-2xl font-bold text-foreground">
                    {(mockStylistData.stylist.ratings || 0).toFixed(1)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <DollarSign className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold text-foreground">
                    €{mockStylistData.stylist.total_revenue || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Number of Bookings</p>
                  <p className="text-2xl font-bold text-foreground">
                    {mockStylistData.stylist.total_bookings || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>


        {/* Dashboard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5 bg-[#6B3F1D] border border-[#6B3F1D]">
            <TabsTrigger value="business" className="flex items-center space-x-2 data-[state=active]:bg-[#6B3F1D] data-[state=active]:text-white text-white hover:text-white">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Business Info</span>
            </TabsTrigger>
            <TabsTrigger value="services" className="flex items-center space-x-2 data-[state=active]:bg-[#6B3F1D] data-[state=active]:text-white text-white hover:text-white">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Services</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center space-x-2 data-[state=active]:bg-[#6B3F1D] data-[state=active]:text-white text-white hover:text-white">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex items-center space-x-2 data-[state=active]:bg-[#6B3F1D] data-[state=active]:text-white text-white hover:text-white">
              <Star className="w-4 h-4" />
              <span className="hidden sm:inline">Reviews</span>
            </TabsTrigger>
            <TabsTrigger value="account" className="flex items-center space-x-2 data-[state=active]:bg-[#6B3F1D] data-[state=active]:text-white text-white hover:text-white">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="business" className="space-y-6">
            {/* Business Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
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
                        className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                      />
                    ) : (
                      <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                        <p className="text-foreground font-medium">
                          {mockStylistData.stylist.business_name || (
                            <span className="text-muted-foreground italic">Add your business name</span>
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
                        className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                      />
                    ) : (
                      <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                        <p className="text-foreground font-medium">
                          {mockStylistData.stylist.headline || (
                            <span className="text-muted-foreground italic">Add a catchy headline</span>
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
                        className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] min-h-[100px]"
                      />
                    ) : (
                      <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20 min-h-[100px]">
                        <p className="text-foreground font-medium">
                          {mockStylistData.stylist.bio || (
                            <span className="text-muted-foreground italic">Write a brief description about yourself</span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Status</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <Badge variant={mockStylistData.stylist.status === 'published' ? 'default' : 'secondary'} className="text-sm">
                        {mockStylistData.stylist.status || 'draft'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-xl font-display text-foreground">Profile Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Verification Status</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Verified</span>
                        <Badge variant={mockStylistData.stylist.is_verified ? 'default' : 'secondary'}>
                          {mockStylistData.stylist.is_verified ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Featured Status</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Featured</span>
                        <Badge variant={mockStylistData.stylist.is_featured ? 'default' : 'secondary'}>
                          {mockStylistData.stylist.is_featured ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Experience</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Years Experience</span>
                        <Badge variant="outline" className="text-sm">
                          {mockStylistData.stylist.years_experience || 0} years
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Specialties</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex flex-wrap gap-2">
                        {mockStylistData.stylist.specialities && mockStylistData.stylist.specialities.length > 0 ? (
                          mockStylistData.stylist.specialities.map((specialty, index) => (
                            <Badge key={index} variant="outline" className="bg-accent/20 text-accent-foreground border-accent text-sm">
                              {specialty}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground italic text-sm">Add your specialties</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Badges</label>
                    <div className="p-3 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex flex-wrap gap-2">
                        {mockStylistData.stylist.badges && mockStylistData.stylist.badges.length > 0 ? (
                          mockStylistData.stylist.badges.map((badge, index) => (
                            <Badge key={index} variant="outline" className="bg-primary/20 text-primary-foreground border-primary text-sm">
                              {badge}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-muted-foreground italic text-sm">Earn badges by completing tasks</span>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Contact Information */}
            <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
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
                        className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                      />
                      <p className="text-xs text-muted-foreground">
                        This will be linked to WhatsApp Business for client communication
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      {mockStylistData.profile.phone_number ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-foreground font-medium">{mockStylistData.profile.phone_number}</span>
                            <a 
                              href={`https://wa.me/${mockStylistData.profile.phone_number.replace(/[^0-9]/g, '')}`}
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
                          <p className="text-muted-foreground italic">Add your phone number to enable WhatsApp Business</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Business Hours */}
            <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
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
                        <div key={day} className="flex items-center space-x-4 p-4 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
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
                                className="rounded border-[#6B3F1D]/30"
                              />
                              <span className="text-sm text-foreground">Open</span>
                            </label>
                            {!hours.closed && (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="time"
                                  value={hours.open}
                                  onChange={(e) => handleBusinessHoursChange(day, 'open', e.target.value)}
                                  className="px-3 py-2 border border-[#6B3F1D]/30 rounded bg-[#e7cfb1] focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none text-sm"
                                />
                                <span className="text-sm text-muted-foreground">to</span>
                                <input
                                  type="time"
                                  value={hours.close}
                                  onChange={(e) => handleBusinessHoursChange(day, 'close', e.target.value)}
                                  className="px-3 py-2 border border-[#6B3F1D]/30 rounded bg-[#e7cfb1] focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none text-sm"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      {mockStylistData.stylist.availability ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {Object.entries(
                              typeof mockStylistData.stylist.availability === 'string' 
                                ? JSON.parse(mockStylistData.stylist.availability) 
                                : mockStylistData.stylist.availability
                            ).map(([day, hours]: [string, any]) => (
                              <div key={day} className="flex items-center justify-between p-3 bg-background rounded-lg border border-[#6B3F1D]/10">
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
                          <p className="text-muted-foreground italic">Set your business hours to let clients know when you're available</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Social Media */}
            <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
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
                          className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-foreground">Website</label>
                        <Input
                          value={editData.social_website}
                          onChange={(e) => setEditData({...editData, social_website: e.target.value})}
                          placeholder="Website URL"
                          className="bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-[#6B3F1D]/5 rounded-lg border border-[#6B3F1D]/20">
                      {mockStylistData.stylist.social_instagram || mockStylistData.stylist.social_website ? (
                        <div className="space-y-3">
                          {mockStylistData.stylist.social_instagram && (
                            <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-[#6B3F1D]/10">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                                  <span className="text-white text-sm font-bold">IG</span>
                                </div>
                                <span className="text-foreground font-medium">Instagram</span>
                              </div>
                              <a 
                                href={mockStylistData.stylist.social_instagram.startsWith('http') ? mockStylistData.stylist.social_instagram : `https://instagram.com/${mockStylistData.stylist.social_instagram}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-sm"
                              >
                                {mockStylistData.stylist.social_instagram}
                              </a>
                            </div>
                          )}
                          {mockStylistData.stylist.social_website && (
                            <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-[#6B3F1D]/10">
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
                          <p className="text-muted-foreground italic">Add your social media links to connect with clients</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Portfolio Images */}
            {mockStylistData.stylist.portfolio && mockStylistData.stylist.portfolio.length > 0 && (
              <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-xl font-display text-foreground">Portfolio Images</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {mockStylistData.stylist.portfolio.map((image: any, index: number) => (
                      <div key={index} className="relative group">
                        <img
                          src={`${import.meta.env.VITE_DIRECTUS_URL}/assets/${image.directus_files_id || image.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`}
                          alt={`Portfolio image ${index + 1}`}
                          className="w-full h-48 object-cover rounded-lg border border-[#6B3F1D]/20 hover:shadow-lg transition-shadow"
                          onError={(e) => {
                            console.error('Failed to load image:', image);
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Cover Image */}
            {mockStylistData.stylist.cover_image && (
              <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-xl font-display text-foreground">Cover Image</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-center">
                    <img
                      src={`${import.meta.env.VITE_DIRECTUS_URL}/assets/${typeof mockStylistData.stylist.cover_image === 'string' ? mockStylistData.stylist.cover_image : (mockStylistData.stylist.cover_image as any)?.directus_files_id || (mockStylistData.stylist.cover_image as any)?.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`}
                      alt="Cover image"
                      className="max-w-full h-64 object-cover rounded-lg border border-[#6B3F1D]/20 hover:shadow-lg transition-shadow"
                      onError={(e) => {
                        console.error('Failed to load cover image:', mockStylistData.stylist.cover_image);
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="services" className="space-y-6">
            <ServiceManagement 
              stylistData={mockStylistData} 
              onUpdate={() => window.location.reload()} 
            />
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
