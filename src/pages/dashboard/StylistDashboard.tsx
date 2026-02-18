import { logger } from "@/utils/logger";

import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import PhoneInput from "react-phone-number-input";
import type { Value as E164Number } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import {
  User,
  Phone,
  MapPin,
  Globe,
  Clock,
  Calendar,
  DollarSign,
  Star,
  Settings,
  LogOut,
  Save,
  X,
  Loader2,
  Navigation,
  Eye,
  UserCircle,
  Edit
} from "lucide-react";
import { useStylistData } from "@/hooks/useStylistData";
import { useToastSimple } from "@/hooks/use-toast-simple";
import { useUser, useClerk, useAuth } from "@clerk/clerk-react";
import { getAccountStatus } from "@/lib/stripe-connect-client";
import { useStylistAuth } from "@/contexts/StylistAuthContext";
import { useAuthStateLock } from "@/hooks/useAuthStateLock";
import { useUserTypeDetection } from "@/hooks/useUserTypeDetection";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
// import { ProfileManagement } from '@/components/dashboard/ProfileManagement';
import { EnhancedServiceManagementV2 } from "@/components/dashboard/EnhancedServiceManagementV2";
import BookingManagement from "@/components/dashboard/BookingManagement";
// import ReviewsManagement from "@/components/dashboard/ReviewsManagement";
import AccountSettings from "@/components/dashboard/AccountSettings";
import { BillingSetup } from "@/components/billing/BillingSetup";
import { ProfilePhotoUpload } from "@/components/dashboard/ProfilePhotoUpload";
import { ProfileCompletionBanner } from "@/components/dashboard/ProfileCompletionBanner";
import { PortfolioImageUpload } from "@/components/dashboard/PortfolioImageUpload";
import { ImageUpload } from "@/components/dashboard/ImageUpload";
import { EnhancedLocationSelector, type LocationData } from "@/components/dashboard/EnhancedLocationSelector";

import { AvailabilityCalendar } from "@/components/dashboard/AvailabilityCalendar";

const StylistDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: clerkUser } = useUser();
  const { signOut, openUserProfile, loaded: clerkLoaded } = useClerk();
  const { user: stylistUser, isLoading: isStylistAuthLoading } =
    useStylistAuth();
  const { stylistData, loading, updateStylistData, refetch } = useStylistData();
  const { showSuccess, showError } = useToastSimple();
  const { canPerformAction, recordAction, isAuthStateLocked } =
    useAuthStateLock();
  const { userType, isLoading: isUserTypeLoading } = useUserTypeDetection();
  const [activeTab, setActiveTab] = useState("business");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editData, setEditData] = useState({
    business_name: "",
    headline: "",
    bio: "",
    phone_number: "",
    social_instagram: "",
    social_website: "",
    location_address: "",
    location_city: "",
    location_postal_code: "",
    location_country: "",
    location_latitude: undefined as number | undefined,
    location_longitude: undefined as number | undefined,
    business_hours: {
      monday: { open: "08:00", close: "17:00", closed: false },
      tuesday: { open: "08:00", close: "17:00", closed: false },
      wednesday: { open: "08:00", close: "17:00", closed: false },
      thursday: { open: "08:00", close: "17:00", closed: false },
      friday: { open: "08:00", close: "17:00", closed: false },
      saturday: { open: "08:00", close: "17:00", closed: true },
      sunday: { open: "08:00", close: "17:00", closed: true },
    },
  });
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const [isUpdatingOnline, setIsUpdatingOnline] = useState(false);
  const [isOpeningProfile, setIsOpeningProfile] = useState(false);
  const [portfolioImages, setPortfolioImages] = useState<any[]>([]);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [phone, setPhone] = useState<E164Number | undefined>();

  const { getToken } = useAuth();
  const [billingReady, setBillingReady] = useState<boolean | null>(null);
  const [showBillingBanner, setShowBillingBanner] = useState(true);

  // Initialize portfolio images and cover image from stylist data
  useEffect(() => {
    // Only run when stylistData actually changes, not on every render
    if (!stylistData) {
      setPortfolioImages([]);
      setCoverImage(null);
      return;
    }

    logger.debug("🔍 Dashboard: stylistData changed:", {
      hasStylistData: !!stylistData,
      hasStylist: !!stylistData?.stylist,
      hasPortfolio: !!stylistData?.stylist?.portfolio,
      portfolioLength: stylistData?.stylist?.portfolio?.length || 0,
      hasCoverImage: !!stylistData?.stylist?.cover_image,
      loading: loading,
    });

    // Handle portfolio images
    if (
      stylistData?.stylist?.portfolio &&
      Array.isArray(stylistData.stylist.portfolio)
    ) {
      logger.debug(
        "🖼️ Loading portfolio images from stylist data:",
        stylistData.stylist.portfolio.length
      );
      setPortfolioImages(stylistData.stylist.portfolio);
    } else {
      logger.debug(
        "🖼️ No portfolio images found in stylist data, clearing local state"
      );
      setPortfolioImages([]);
    }

    // Handle cover image - extract ID properly and use getDirectusAssetUrl
    (async () => {
      if (stylistData?.stylist?.cover_image) {
        logger.debug(
          "🖼️ Loading cover image from stylist data:",
          stylistData.stylist.cover_image
        );

        let coverImageId: string | null = null;
        if (typeof stylistData.stylist.cover_image === "string") {
          coverImageId = stylistData.stylist.cover_image;
        } else if ((stylistData.stylist.cover_image as any)?.id) {
          coverImageId = (stylistData.stylist.cover_image as any).id;
        } else if ((stylistData.stylist.cover_image as any)?.directus_files_id) {
          const fileId = (stylistData.stylist.cover_image as any).directus_files_id;
          coverImageId = typeof fileId === 'string' ? fileId : fileId?.id;
        }

        if (coverImageId) {
          try {
            const { getDirectusAssetUrl } = await import('@/lib/directus-blog');
            const coverImageUrl = getDirectusAssetUrl(coverImageId, { width: 800, quality: 80 }, { autoFormat: true, responsive: true });
            setCoverImage(coverImageUrl);
            logger.debug("✅ Cover image URL generated:", coverImageUrl);
          } catch (error) {
            logger.error("❌ Failed to generate cover image URL:", error);
            setCoverImage(null);
          }
        } else {
          logger.debug("⚠️ Could not extract cover image ID");
          setCoverImage(null);
        }
      } else {
        logger.debug(
          "🖼️ No cover image found in stylist data, clearing local state"
        );
        setCoverImage(null);
      }
    })();
  }, [
    stylistData?.stylist?.id,
    stylistData?.stylist?.portfolio?.length,
    stylistData?.stylist?.cover_image,
  ]);

  useEffect(() => {
    const checkBillingStatus = async () => {
      if (stylistData?.stylist?.id) {
        try {
          const token = await getToken({ template: 'stripe-api' });
          if (token) {
            const status = await getAccountStatus(stylistData.stylist.id, token);
            setBillingReady(status.isReady ?? false);
          }
        } catch (error) {
          logger.error('Failed to check billing status:', error);
        }
      }
    };
    checkBillingStatus();
  }, [stylistData?.stylist?.id, getToken]);

  const handleExplore = () => {
    navigate("/search");
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showSuccess("Signed out successfully!");
    } catch (error) {
      logger.error("Failed to sign out:", error);
      showError("Failed to sign out. Please try again.");
    }
  };

  const handleOpenClerkProfile = async () => {
    setIsOpeningProfile(true);
    try {
      // Open Clerk's native user profile modal
      await openUserProfile({
        appearance: {
          variables: {
            colorPrimary: "#6B3F1D",
            colorBackground: "#e7cfb1",
            colorText: "#1a0f0a",
          },
        },
      });
    } catch (error) {
      logger.error("Failed to open Clerk profile:", error);
      showError("Failed to open profile settings. Please try again.");
    } finally {
      setIsOpeningProfile(false);
    }
  };

  const handleGoToAccountSettings = () => {
    setActiveTab("account");
  };

  const handleOnlineToggle = async (isOnline: boolean) => {
    setIsUpdatingOnline(true);
    try {
      if (updateStylistData) {
        await updateStylistData({
          stylist: {
            is_online: isOnline,
          },
        });

        // Force a data refresh to ensure UI shows updated data
        logger.debug("🔄 Refreshing data to show updated online status...");
        await refetch();
      }
      showSuccess(`You are now ${isOnline ? "online" : "offline"}!`);
    } catch (error) {
      logger.error("Failed to update online status:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      showError(
        "Failed to update online status",
        `Please try again. ${errorMessage}`
      );
    } finally {
      setIsUpdatingOnline(false);
    }
  };

  const handlePortfolioImagesUpdate = async (images: any[]) => {
    logger.debug("🖼️ Portfolio images updated callback:", images.length);

    // Note: PortfolioImageUpload already updates the backend via updateStylistPortfolio
    // and refreshes the data. We just need to update local state and ensure UI is refreshed
    setPortfolioImages(images);

    // Force a data refresh to ensure UI shows updated data from the server
    try {
      logger.debug("🔄 Refreshing data to show updated portfolio...");
      await refetch();

      // After refetch, the useEffect will update portfolioImages from stylistData
      logger.debug("✅ Data refreshed, portfolio images should now be visible");
    } catch (error) {
      logger.error("❌ Failed to refresh data after portfolio update:", error);
      // Don't show error - the images might still be uploaded successfully
      // The success message is already shown by PortfolioImageUpload
    }
  };

  const handleCoverImageUpdate = async (imageUrl: string | null) => {
    logger.debug("🖼️ Cover image updated:", imageUrl);

    // Note: ProfilePhotoUpload already updates the backend via updateStylistCoverImage
    // We just need to refetch the data to get the updated image
    // Set the preview URL temporarily while we refetch
    if (imageUrl) {
      setCoverImage(imageUrl);
    }

    setIsUpdatingPhoto(true);

    // Force a data refresh to ensure UI shows updated data from the server
    try {
      logger.debug("🔄 Refreshing data to show updated cover image...");
      await refetch();

      // After refetch, the useEffect will update coverImage from stylistData
      logger.debug("✅ Data refreshed, cover image should now be visible");
    } catch (error) {
      logger.error("❌ Failed to refresh data after cover image update:", error);
      // Don't show error to user - the image might still be uploaded successfully
    } finally {
      setIsUpdatingPhoto(false);
    }
  };

  const handleEdit = () => {
    if (displayStylistData?.stylist) {
      // Parse existing business hours or use defaults
      let businessHours = {
        monday: { open: "08:00", close: "17:00", closed: false },
        tuesday: { open: "08:00", close: "17:00", closed: false },
        wednesday: { open: "08:00", close: "17:00", closed: false },
        thursday: { open: "08:00", close: "17:00", closed: false },
        friday: { open: "08:00", close: "17:00", closed: false },
        saturday: { open: "08:00", close: "17:00", closed: true },
        sunday: { open: "08:00", close: "17:00", closed: true },
      };

      if (displayStylistData.stylist.availability) {
        try {
          const parsed =
            typeof displayStylistData.stylist.availability === "string"
              ? JSON.parse(displayStylistData.stylist.availability)
              : displayStylistData.stylist.availability;
          businessHours = { ...businessHours, ...parsed };
        } catch (e) {
          logger.debug("Using default business hours");
        }
      }

      setEditData({
        business_name: displayStylistData.stylist.business_name || "",
        headline: displayStylistData.stylist.headline || "",
        bio: displayStylistData.stylist.bio || "",
        phone_number: displayStylistData.profile?.phone_number || "",
        social_instagram: displayStylistData.stylist.social_instagram || "",
        social_website: displayStylistData.stylist.social_website || "",
        location_address: displayStylistData.stylist.location_address || "",
        location_city: displayStylistData.stylist.location_city || "",
        location_postal_code: displayStylistData.stylist.location_postal_code || "",
        location_country: displayStylistData.stylist.location_country || "",
        location_latitude: displayStylistData.stylist.location_latitude,
        location_longitude: displayStylistData.stylist.location_longitude,
        business_hours: businessHours,
      });

      // Initialize phone state for international phone input
      const currentPhone =
        (displayStylistData.profile?.phone_number as E164Number) || undefined;
      logger.debug("🔍 Phone initialization debug:", {
        currentPhone,
        phoneType: typeof currentPhone,
        profile: displayStylistData.profile,
      });
      setPhone(currentPhone);
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (displayStylistData?.stylist) {
      try {
        setIsSaving(true);
        logger.debug("💾 Saving stylist data...", {
          business_name: editData.business_name,
          headline: editData.headline,
          bio: editData.bio,
          phone_number: phone,
          phone_type: typeof phone,
          phone_length: phone?.length,
          social_instagram: editData.social_instagram,
          social_website: editData.social_website,
          availability: editData.business_hours,
        });

        // Note: Optimistic updates are handled by the useStylistData hook
        // The UI will update automatically when the data is refreshed

        // Update the stylist data using the robust API
        await updateStylistData({
          business_name: editData.business_name,
          headline: editData.headline,
          bio: editData.bio,
          social_instagram: editData.social_instagram,
          social_website: editData.social_website,
          location_address: editData.location_address,
          location_latitude: editData.location_latitude,
          location_longitude: editData.location_longitude,
          location_city: editData.location_city,
          location_postal_code: editData.location_postal_code,
          location_country: editData.location_country,
          availability: editData.business_hours,
          phone_number: phone, // Use the international phone number
        });

        logger.debug("✅ Stylist data saved successfully");

        // Force a data refresh to ensure UI shows updated data
        logger.debug("🔄 Refreshing data to show updated information...");
        await refetch();

        // Update the display data with the new phone number
        if (displayStylistData.profile) {
          displayStylistData.profile.phone_number = phone || "";
        }

        showSuccess("Business information updated successfully!");
        setIsEditing(false);
      } catch (error) {
        logger.error("❌ Failed to update stylist data:", error);
        showError("Failed to save changes. Please try again.");

        // Revert optimistic update on error
        if (stylistData) {
          await refetch();
        }
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset phone state to current value
    setPhone(
      (displayStylistData?.profile?.phone_number as E164Number) || undefined
    );
  };

  const handleBusinessHoursChange = (
    day: string,
    field: string,
    value: any
  ) => {
    setEditData((prev) => ({
      ...prev,
      business_hours: {
        ...prev.business_hours,
        [day]: {
          ...prev.business_hours[day as keyof typeof prev.business_hours],
          [field]: value,
        },
      },
    }));
  };

  // Enhanced redirect logic with better user type detection
  useEffect(() => {
    // Only check in production and if we don't have a stylist user
    if (!stylistUser && import.meta.env.PROD) {
      logger.debug(
        "🔍 StylistDashboard: Checking user authentication and type..."
      );

      // Check if auth state is locked to prevent infinite loops
      if (isAuthStateLocked()) {
        logger.warn(
          "🔒 StylistDashboard: Auth state is locked, allowing access to prevent infinite loop"
        );
        return; // Allow access to prevent infinite loop
      }

      // Check for stylist onboarding data as strong indicator
      const stylistOnboardingData = localStorage.getItem(
        "stylistOnboardingData"
      );
      const userType = localStorage.getItem("user_type");

      if (stylistOnboardingData || userType === "stylist") {
        logger.debug(
          "✅ StylistDashboard: Found stylist indicators, allowing access"
        );
        return; // Allow access based on stored data
      }

      // Check if user is authenticated with Clerk but not recognized as stylist
      if (clerkUser && clerkLoaded) {
        logger.debug(
          "🔍 StylistDashboard: User is authenticated with Clerk but not recognized as stylist"
        );

        // Try to set user type based on current route
        if (canPerformAction("setUserType")) {
          recordAction("setUserType");
          // Set user type in Clerk metadata
          clerkUser
            .update({
              unsafeMetadata: {
                ...clerkUser.unsafeMetadata,
                userType: "stylist",
              },
            })
            .then(() => {
              logger.debug(
                "✅ StylistDashboard: User type set to stylist in Clerk metadata"
              );
              // Set in localStorage as backup
              localStorage.setItem("user_type", "stylist");
            })
            .catch((error) => {
              logger.warn(
                "⚠️ StylistDashboard: Failed to set user type in Clerk metadata:",
                error
              );
            });

          // Allow access while user type is being set
          return;
        }
      }

      // Only redirect if we can perform the action and no stylist indicators found
      if (canPerformAction("redirectToSignIn")) {
        logger.debug(
          "🚫 StylistDashboard: No stylist indicators found, redirecting to sign-in"
        );
        recordAction("redirectToSignIn");
        navigate("/sign-in", { replace: true });
      } else {
        logger.warn("🔒 StylistDashboard: Redirect blocked by auth state lock");
        // Allow access to prevent infinite loop
      }
    }
  }, [
    stylistUser,
    clerkUser,
    clerkLoaded,
    navigate,
    isAuthStateLocked,
    canPerformAction,
    recordAction,
  ]);

  // Show loading state while checking authentication
  if (!stylistUser && import.meta.env.PROD) {
    // Check if user has stylist onboarding data as fallback
    const stylistOnboardingData = localStorage.getItem("stylistOnboardingData");
    const userType = localStorage.getItem("user_type");

    if (stylistOnboardingData || userType === "stylist") {
      logger.debug(
        "🔍 StylistDashboard: Found stylist indicators, allowing access as fallback"
      );
      // Allow access even if not recognized as stylist
    } else if (clerkUser && clerkLoaded) {
      // User is authenticated with Clerk, allow access
      logger.debug(
        "🔍 StylistDashboard: User is authenticated with Clerk, allowing access"
      );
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
      logger.debug(
        "🔄 Initializing stylist data for Clerk user:",
        clerkUser.id
      );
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

  if (userType === "client" && !stylistData) {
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
              You're currently logged in as a client. To access the stylist
              dashboard, you need to switch to stylist mode.
            </p>
            <div className="space-y-3">
              <Button
                onClick={() => navigate("/onboarding/stylist/personal")}
                variant="hero"
                size="lg"
                className="w-full"
              >
                Become a Stylist
              </Button>
              <Button
                onClick={() => navigate("/discovery")}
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

  if (!stylistData && userType === "stylist") {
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
              We couldn't find your stylist profile. Please complete your
              onboarding.
            </p>
            <Button
              onClick={() => navigate("/onboarding/stylist/personal")}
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

  // Use real stylist data instead of mock data
  const displayStylistData = stylistData;

  // Helper function to check if a field has meaningful data
  const hasData = (value: any): boolean => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string") return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") return Object.keys(value).length > 0;
    return true;
  };

  // Helper function to get display value or empty state message
  // const getDisplayValue = (value: any, emptyMessage: string): string => {
  //   return hasData(value) ? value : emptyMessage;
  // };

  // Ensure displayStylistData is never null
  if (!displayStylistData) {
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
                <Badge
                  variant="secondary"
                  className="bg-transparent border-0 px-0 py-0 shadow-none"
                >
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
                  {clerkUser?.imageUrl ? (
                    <img
                      src={clerkUser.imageUrl}
                      alt={clerkUser.fullName || "User"}
                      className="h-8 w-8 rounded-full object-cover"
                      style={{
                        backgroundColor: "transparent",
                        color: "white",
                      }}
                    />
                  ) : (
                    <span className="text-white text-sm font-semibold">
                      {clerkUser?.firstName?.charAt(0) ||
                        clerkUser?.emailAddresses?.[0]?.emailAddress?.charAt(
                          0
                        ) ||
                        "U"}
                    </span>
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  className="w-56 bg-background border-strandly-brown/30 shadow-warm"
                  align="end"
                  forceMount
                >
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-foreground">
                        {clerkUser?.fullName || "User"}
                      </p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {clerkUser?.primaryEmailAddress?.emailAddress ||
                          "No email"}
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
                    <span>
                      {isOpeningProfile ? "Opening..." : "Manage account"}
                    </span>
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

      {/* Floating Billing Setup Banner - Bottom Left */}
      {billingReady === false && showBillingBanner && (
        <div className="fixed bottom-24 sm:bottom-6 left-6 z-50 max-w-md animate-in slide-in-from-bottom duration-500">
          <Card className="border-2 border-[#6B3F1D] bg-[#e7cfb1] shadow-2xl relative">
            <button
              onClick={() => setShowBillingBanner(false)}
              className="absolute top-2 right-2 p-1 rounded-full hover:bg-[#6B3F1D]/10 text-[#6B3F1D] transition-colors"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
            <CardContent className="p-4">
              <div className="flex items-start gap-3 mb-3">
                <div className="p-2 bg-[#6B3F1D] rounded-full flex-shrink-0">
                  <DollarSign className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[#6B3F1D] text-base mb-1">Payment Setup Required</h3>
                  <p className="text-sm text-[#6B3F1D]/80 leading-snug">
                    You need to complete your payment setup to receive payouts from bookings.
                  </p>
                </div>
              </div>
              <Button
                variant="default"
                className="w-full bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white border-none"
                onClick={() => setActiveTab("billing")}
              >
                Setup Payments
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 sm:pb-8">
        {/* Profile Completion Banner */}
        {displayStylistData && (
          <ProfileCompletionBanner
            billingReady={billingReady === null ? undefined : billingReady}
            onEdit={(section) => {
              // Navigate to the appropriate section for editing
              if (section === "billing_setup") {
                setActiveTab("billing");
              } else if (section === "availability") {
                setActiveTab("availability");
                setIsEditing(false); // Availability has its own save button
              } else if (section === "cover_image" || section === "portfolio") {
                setActiveTab("business");
                setIsEditing(false); // These are separate components
                // Small delay to ensure tab has switched before scrolling
                setTimeout(() => {
                  const elementId = section === "cover_image" ? "cover-image-section" : "portfolio-section";
                  document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 100);
              } else if (
                section === "social_instagram" ||
                section === "social_website"
              ) {
                setActiveTab("business");
                setIsEditing(true);
                // Scroll to social media section
                setTimeout(() => {
                  document.getElementById("social-media-section")?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 100);
              } else {
                // Default to business info
                setActiveTab("business");
                setIsEditing(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        )}

        {/* Profile Summary Section */}
        <div className="mb-8">
          <ProfilePhotoUpload
            currentImage={(() => {
              const coverImage = stylistData?.stylist?.cover_image;
              logger.debug(
                "🔍 DEBUG: Cover image data for ProfilePhotoUpload:",
                coverImage
              );
              if (coverImage) {
                // Extract the image ID (not URL) - ProfilePhotoUpload will handle URL generation
                if (typeof coverImage === "string") {
                  return coverImage; // Already an ID string
                } else if ((coverImage as any)?.id) {
                  return (coverImage as any).id; // Extract ID from object
                } else if ((coverImage as any)?.directus_files_id) {
                  const fileId = (coverImage as any).directus_files_id;
                  return typeof fileId === 'string' ? fileId : fileId?.id; // Extract ID from nested object
                }
              }
              return coverImage || undefined; // Return coverImage or undefined
            })()}
            onImageUpdate={handleCoverImageUpdate}
            isOnline={stylistData?.stylist?.is_online || false}
            onOnlineToggle={handleOnlineToggle}
            isUpdating={isUpdatingPhoto || isUpdatingOnline}
            userName={
              `${stylistData?.profile?.first_name || ""} ${stylistData?.profile?.last_name || ""
                }`.trim() ||
              clerkUser?.fullName ||
              "Stylist Name"
            }
            userEmail={
              clerkUser?.primaryEmailAddress?.emailAddress ||
              "stylist@example.com"
            }
            userBio={stylistData?.stylist?.bio || ""}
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
                  <p className="text-sm font-medium text-muted-foreground">
                    Rating
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {hasData(displayStylistData.stylist.ratings) &&
                      displayStylistData.stylist.ratings > 0
                      ? displayStylistData.stylist.ratings.toFixed(1)
                      : "N/A"}
                  </p>
                  {!hasData(displayStylistData.stylist.ratings) ||
                    displayStylistData.stylist.ratings === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">
                      Complete bookings to get rated
                    </p>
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
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {hasData(displayStylistData.stylist.total_revenue) &&
                      (displayStylistData.stylist.total_revenue || 0) > 0
                      ? `€${displayStylistData.stylist.total_revenue}`
                      : "€0.00"}
                  </p>
                  {!hasData(displayStylistData.stylist.total_revenue) ||
                    displayStylistData.stylist.total_revenue === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">
                      Start booking to earn revenue
                    </p>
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
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Bookings
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {displayStylistData.stylist.total_bookings || 0}
                  </p>
                  {!hasData(displayStylistData.stylist.total_bookings) ||
                    displayStylistData.stylist.total_bookings === 0 ? (
                    <p className="text-xs text-muted-foreground mt-1 opacity-75">
                      Complete your profile to get bookings
                    </p>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Dashboard Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          {/* Desktop Tabs */}
          <TabsList className="hidden sm:grid w-full grid-cols-6 bg-strandly-brown border border-strandly-brown">
            <TabsTrigger
              value="business"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <User className="w-4 h-4" />
              <span>Business Info</span>
            </TabsTrigger>
            <TabsTrigger
              value="availability"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <Calendar className="w-4 h-4" />
              <span>Availability</span>
            </TabsTrigger>
            <TabsTrigger
              value="services"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <Settings className="w-4 h-4" />
              <span>Services</span>
            </TabsTrigger>
            <TabsTrigger
              value="bookings"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <Calendar className="w-4 h-4" />
              <span>Bookings</span>
            </TabsTrigger>
            <TabsTrigger
              value="billing"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <DollarSign className="w-4 h-4" />
              <span>Billing</span>
            </TabsTrigger>
            <TabsTrigger
              value="account"
              className="flex items-center space-x-2 data-[state=active]:bg-strandly-brown data-[state=active]:text-white text-white hover:text-white"
            >
              <Settings className="w-4 h-4" />
              <span>Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Mobile Bottom Navigation */}
          <div className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-strandly-brown border-t border-strandly-brown">
            <div className="grid grid-cols-6 h-16">
              <button
                onClick={() => setActiveTab("business")}
                className={`flex flex-col items-center justify-center space-y-1 px-1 py-2 ${activeTab === "business"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
                  } transition-colors`}
              >
                <User className="w-5 h-5" />
                <span className="text-[10px] font-medium">Business</span>
              </button>
              <button
                onClick={() => setActiveTab("availability")}
                className={`flex flex-col items-center justify-center space-y-1 px-1 py-2 ${activeTab === "availability"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
                  } transition-colors`}
              >
                <Calendar className="w-5 h-5" />
                <span className="text-[10px] font-medium">Avail</span>
              </button>
              <button
                onClick={() => setActiveTab("services")}
                className={`flex flex-col items-center justify-center space-y-1 px-1 py-2 ${activeTab === "services"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
                  } transition-colors`}
              >
                <Settings className="w-5 h-5" />
                <span className="text-[10px] font-medium">Services</span>
              </button>
              <button
                onClick={() => setActiveTab("bookings")}
                className={`flex flex-col items-center justify-center space-y-1 px-1 py-2 ${activeTab === "bookings"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
                  } transition-colors`}
              >
                <Calendar className="w-5 h-5" />
                <span className="text-[10px] font-medium">Bookings</span>
              </button>
              <button
                onClick={() => setActiveTab("billing")}
                className={`flex flex-col items-center justify-center space-y-1 px-1 py-2 ${activeTab === "billing"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
                  } transition-colors`}
              >
                <DollarSign className="w-5 h-5" />
                <span className="text-[10px] font-medium">Billing</span>
              </button>
              <button
                onClick={() => setActiveTab("account")}
                className={`flex flex-col items-center justify-center space-y-1 px-2 py-2 ${activeTab === "account"
                  ? "bg-strandly-brown text-white"
                  : "text-white/70 hover:text-white hover:bg-strandly-brown/80"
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
                  <CardTitle className="text-xl font-display text-foreground">
                    Business Information
                  </CardTitle>
                  {!isEditing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEdit}
                      className="flex items-center gap-2"
                    >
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancel}
                        className="flex items-center gap-2"
                      >
                        <X className="w-4 h-4" />
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Business Name
                    </label>
                    {isEditing ? (
                      <Input
                        value={editData.business_name}
                        onChange={(e) =>
                          setEditData({
                            ...editData,
                            business_name: e.target.value,
                          })
                        }
                        placeholder="Enter your business name"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                        <p className="text-foreground font-medium">
                          {hasData(displayStylistData.stylist.business_name) ? (
                            displayStylistData.stylist.business_name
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
                    <label className="text-sm font-medium text-foreground">
                      Headline
                    </label>
                    {isEditing ? (
                      <Input
                        value={editData.headline}
                        onChange={(e) =>
                          setEditData({ ...editData, headline: e.target.value })
                        }
                        placeholder="e.g., Professional Hair Stylist"
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                        <p className="text-foreground font-medium">
                          {hasData(displayStylistData.stylist.headline) ? (
                            displayStylistData.stylist.headline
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
                    <label className="text-sm font-medium text-foreground">
                      Bio
                    </label>
                    {isEditing ? (
                      <Textarea
                        value={editData.bio}
                        onChange={(e) =>
                          setEditData({ ...editData, bio: e.target.value })
                        }
                        placeholder="Tell us about yourself and your experience..."
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown min-h-[100px]"
                      />
                    ) : (
                      <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20 min-h-[100px]">
                        <p className="text-foreground font-medium">
                          {hasData(displayStylistData.stylist.bio) ? (
                            displayStylistData.stylist.bio
                          ) : (
                            <span className="text-muted-foreground italic flex items-center gap-2 opacity-75">
                              <User className="w-4 h-4" />
                              Share your story and expertise with potential
                              clients
                            </span>
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 pt-4 border-t border-strandly-brown/20">
                    <h3 className="text-lg font-medium text-foreground">Location</h3>
                    
                    {isEditing ? (
                      <EnhancedLocationSelector
                        initialAddress={editData.location_address}
                        initialLatitude={editData.location_latitude}
                        initialLongitude={editData.location_longitude}
                        onLocationChange={(location: LocationData) => {
                          setEditData({
                            ...editData,
                            location_address: location.address,
                            location_city: location.city,
                            location_postal_code: location.postalCode,
                            location_country: location.country,
                            location_latitude: location.latitude,
                            location_longitude: location.longitude
                          });
                        }}
                      />
                    ) : (
                      <div className="space-y-3">
                        <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="sm:col-span-2">
                              <div className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-strandly-brown/70 mt-0.5 shrink-0" />
                                <div>
                                  <p className="text-xs text-muted-foreground mb-0.5">Address</p>
                                  <p className="text-sm font-medium text-foreground break-words">
                                    {hasData(displayStylistData.stylist.location_address) ? (
                                      displayStylistData.stylist.location_address
                                    ) : (
                                      <span className="text-muted-foreground italic opacity-75">Not set</span>
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex items-start gap-2">
                              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                                <span className="text-xs font-bold text-strandly-brown/70">C</span>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-0.5">City</p>
                                <p className="text-sm font-medium text-foreground">
                                  {hasData(displayStylistData.stylist.location_city) ? (
                                    displayStylistData.stylist.location_city
                                  ) : (
                                    <span className="text-muted-foreground italic opacity-75">Not set</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-start gap-2">
                              <div className="w-4 h-4 flex items-center justify-center shrink-0">
                                <span className="text-xs font-bold text-strandly-brown/70">#</span>
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground mb-0.5">Postleitzahl</p>
                                <p className="text-sm font-medium text-foreground">
                                  {hasData(displayStylistData.stylist.location_postal_code) ? (
                                    displayStylistData.stylist.location_postal_code
                                  ) : (
                                    <span className="text-muted-foreground italic opacity-75">Not set</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-start gap-2">
                              <Globe className="w-4 h-4 text-strandly-brown/70 mt-0.5 shrink-0" />
                              <div>
                                <p className="text-xs text-muted-foreground mb-0.5">Country</p>
                                <p className="text-sm font-medium text-foreground">
                                  {hasData(displayStylistData.stylist.location_country) ? (
                                    displayStylistData.stylist.location_country
                                  ) : (
                                    <span className="text-muted-foreground italic opacity-75">Not set</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            {(displayStylistData.stylist.location_latitude && displayStylistData.stylist.location_longitude) && (
                              <div className="sm:col-span-2 pt-2 border-t border-strandly-brown/10 mt-1">
                                <div className="flex items-start gap-2">
                                  <Navigation className="w-4 h-4 text-strandly-brown/70 mt-0.5 shrink-0" />
                                  <div>
                                    <p className="text-xs text-muted-foreground mb-0.5">Coordinates</p>
                                    <p className="text-xs font-mono text-foreground/70 break-all">
                                      {Number(displayStylistData.stylist.location_latitude).toFixed(6)}, {Number(displayStylistData.stylist.location_longitude).toFixed(6)}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Status
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Profile Status</span>
                        <Badge
                          variant={
                            displayStylistData.stylist.status === "published"
                              ? "default"
                              : "secondary"
                          }
                          className="text-sm"
                        >
                          {displayStylistData.stylist.status || "draft"}
                        </Badge>
                      </div>
                      {displayStylistData.stylist.status !== "published" && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Complete your profile to publish and start receiving
                          bookings
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader>
                  <CardTitle className="text-xl font-display text-foreground">
                    Profile Status
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Verification Status
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Verified</span>
                        <Badge
                          variant={
                            displayStylistData.stylist.is_verified
                              ? "default"
                              : "secondary"
                          }
                        >
                          {displayStylistData.stylist.is_verified
                            ? "Yes"
                            : "No"}
                        </Badge>
                      </div>
                      {!displayStylistData.stylist.is_verified && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Complete verification to build trust with clients
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Featured Status
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">Featured</span>
                        <Badge
                          variant={
                            displayStylistData.stylist.is_featured
                              ? "default"
                              : "secondary"
                          }
                        >
                          {displayStylistData.stylist.is_featured
                            ? "Yes"
                            : "No"}
                        </Badge>
                      </div>
                      {!displayStylistData.stylist.is_featured && (
                        <p className="text-xs text-muted-foreground mt-2 opacity-75">
                          Build your reputation to become featured
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Experience
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center justify-between">
                        <span className="text-foreground">
                          Years Experience
                        </span>
                        {hasData(displayStylistData.stylist.years_experience) &&
                          (displayStylistData.stylist.years_experience || 0) >
                          0 ? (
                          <Badge variant="outline" className="text-sm">
                            {displayStylistData.stylist.years_experience} years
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
                    <label className="text-sm font-medium text-foreground">
                      Specialties
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex flex-wrap gap-2">
                        {hasData(displayStylistData.stylist.specialities) ? (
                          (displayStylistData.stylist.specialities || []).map(
                            (specialty, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="bg-accent/20 text-accent-foreground border-accent text-sm"
                              >
                                {specialty}
                              </Badge>
                            )
                          )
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
                    <label className="text-sm font-medium text-foreground">
                      Badges
                    </label>
                    <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex flex-wrap gap-2">
                        {hasData(displayStylistData.stylist.badges) ? (
                          (displayStylistData.stylist.badges || []).map(
                            (badge, index) => (
                              <Badge
                                key={index}
                                variant="outline"
                                className="bg-primary/20 text-primary-foreground border-primary text-sm"
                              >
                                {badge}
                              </Badge>
                            )
                          )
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

            {/* Contact Information - Hidden for now */}
            {false && (
              <Card className="bg-background border-strandly-brown/30 shadow-warm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-xl font-display text-foreground">
                    Contact Information
                  </CardTitle>
                  {!isEditing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEdit}
                      className="flex items-center gap-2"
                    >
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
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancel}
                        className="flex items-center gap-2"
                      >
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
                        <PhoneInput
                          international
                          defaultCountry="US"
                          value={phone}
                          onChange={setPhone}
                          placeholder="Enter your phone number"
                          className="w-full [&_.PhoneInputInput]:w-full [&_.PhoneInputInput]:p-3 [&_.PhoneInputInput]:bg-warm-beige [&_.PhoneInputInput]:border [&_.PhoneInputInput]:border-strandly-brown/30 [&_.PhoneInputInput]:rounded-md [&_.PhoneInputInput]:focus:border-strandly-brown [&_.PhoneInputInput]:focus:ring-strandly-brown [&_.PhoneInputInput]:focus:outline-none [&_.PhoneInputCountrySelect]:bg-warm-beige [&_.PhoneInputCountrySelect]:border [&_.PhoneInputCountrySelect]:border-strandly-brown/30 [&_.PhoneInputCountrySelect]:rounded-l-md [&_.PhoneInputCountrySelect]:border-r-0"
                          style={
                            {
                              "--PhoneInputCountryFlag-height": "1.5em",
                              "--PhoneInputCountrySelectArrow-color": "#6B3F1D",
                            } as React.CSSProperties
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          This will be linked to WhatsApp Business for client
                          communication
                        </p>
                      </div>
                    ) : (
                      <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                        <div className="text-center py-4">
                          <Phone className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground italic flex items-center justify-center gap-2 opacity-75">
                            <Phone className="w-4 h-4" />
                            Phone number hidden from public profile
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Business Hours */}
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-xl font-display text-foreground">
                  Business Hours
                </CardTitle>
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleEdit}
                    className="flex items-center gap-2"
                  >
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancel}
                      className="flex items-center gap-2"
                    >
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
                      {Object.entries(editData.business_hours).map(
                        ([day, hours]) => (
                          <div
                            key={day}
                            className="flex items-center space-x-4 p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20"
                          >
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
                                  onChange={(e) =>
                                    handleBusinessHoursChange(
                                      day,
                                      "closed",
                                      !e.target.checked
                                    )
                                  }
                                  className="rounded border-strandly-brown/30"
                                />
                                <span className="text-sm text-foreground">
                                  Open
                                </span>
                              </label>
                              {!hours.closed && (
                                <div className="flex items-center space-x-2">
                                  <input
                                    type="time"
                                    value={hours.open}
                                    onChange={(e) =>
                                      handleBusinessHoursChange(
                                        day,
                                        "open",
                                        e.target.value
                                      )
                                    }
                                    className="px-3 py-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none text-sm"
                                  />
                                  <span className="text-sm text-muted-foreground">
                                    to
                                  </span>
                                  <input
                                    type="time"
                                    value={hours.close}
                                    onChange={(e) =>
                                      handleBusinessHoursChange(
                                        day,
                                        "close",
                                        e.target.value
                                      )
                                    }
                                    className="px-3 py-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none text-sm"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      {hasData(displayStylistData.stylist.availability) ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {Object.entries(
                              typeof displayStylistData.stylist.availability ===
                                "string"
                                ? JSON.parse(
                                  displayStylistData.stylist.availability
                                )
                                : displayStylistData.stylist.availability
                            ).map(([day, hours]: [string, any]) => (
                              <div
                                key={day}
                                className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10"
                              >
                                <span className="text-sm font-medium text-foreground capitalize">
                                  {day}
                                </span>
                                <span className="text-sm text-muted-foreground">
                                  {hours.closed
                                    ? "Closed"
                                    : `${hours.open} - ${hours.close}`}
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
                            Set your business hours to let clients know when
                            you're available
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
                <CardTitle className="text-xl font-display text-foreground">
                  Social Media
                </CardTitle>
                {!isEditing ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleEdit}
                    className="flex items-center gap-2"
                  >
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
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCancel}
                      className="flex items-center gap-2"
                    >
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
                        <label className="block text-sm font-medium text-foreground">
                          Instagram
                        </label>
                        <Input
                          value={editData.social_instagram}
                          onChange={(e) =>
                            setEditData({
                              ...editData,
                              social_instagram: e.target.value,
                            })
                          }
                          placeholder="Instagram handle or URL"
                          className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="block text-sm font-medium text-foreground">
                          Website
                        </label>
                        <Input
                          value={editData.social_website}
                          onChange={(e) =>
                            setEditData({
                              ...editData,
                              social_website: e.target.value,
                            })
                          }
                          placeholder="Website URL"
                          className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      {hasData(displayStylistData.stylist.social_instagram) ||
                        hasData(displayStylistData.stylist.social_website) ? (
                        <div className="space-y-3">
                          {hasData(
                            displayStylistData.stylist.social_instagram
                          ) && (
                              <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-sm font-bold">
                                      IG
                                    </span>
                                  </div>
                                  <span className="text-foreground font-medium">
                                    Instagram
                                  </span>
                                </div>
                                <a
                                  href={
                                    (
                                      displayStylistData.stylist
                                        .social_instagram || ""
                                    ).startsWith("http")
                                      ? displayStylistData.stylist
                                        .social_instagram
                                      : `https://instagram.com/${displayStylistData.stylist.social_instagram}`
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline text-sm"
                                >
                                  {displayStylistData.stylist.social_instagram}
                                </a>
                              </div>
                            )}
                          {hasData(
                            displayStylistData.stylist.social_website
                          ) && (
                              <div className="flex items-center justify-between p-3 bg-background rounded-lg border border-strandly-brown/10">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                                    <Globe className="w-4 h-4 text-white" />
                                  </div>
                                  <span className="text-foreground font-medium">
                                    Website
                                  </span>
                                </div>
                                <a
                                  href={displayStylistData.stylist.social_website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline text-sm"
                                >
                                  {displayStylistData.stylist.social_website}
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

          <TabsContent value="availability" className="space-y-6">
            <Card className="bg-background border-strandly-brown/30 shadow-warm">
              <CardHeader>
                <CardTitle className="text-xl font-display text-foreground">
                  Manage Availability
                </CardTitle>
              </CardHeader>
              <CardContent>
                <AvailabilityCalendar
                  key={JSON.stringify(displayStylistData.stylist.availability || {})}
                  availability={
                    typeof displayStylistData.stylist.availability === "string"
                      ? JSON.parse(displayStylistData.stylist.availability)
                      : displayStylistData.stylist.availability || {}
                  }
                  onSave={async (newAvailability) => {
                    try {
                      await updateStylistData({
                        availability: newAvailability,
                      });
                      await refetch();
                      showSuccess("Availability updated successfully!");
                    } catch (error) {
                      logger.error("Failed to update availability:", error);
                      showError("Failed to update availability. Please try again.");
                    }
                  }}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services" className="space-y-6">
            {stylistData ? (
              <EnhancedServiceManagementV2
                stylistData={stylistData}
                onUpdate={async () => {
                  // Refresh data without page reload to prevent app glitching
                  logger.debug("🔄 Service updated, refreshing data...");
                  await refetch();
                }}
              />
            ) : (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Loading stylist data...
                  </p>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="bookings" className="space-y-6">
            <BookingManagement />
          </TabsContent>

          {/* <TabsContent value="reviews" className="space-y-6">
            <ReviewsManagement />
          </TabsContent> */}

          {/* Account Settings Tab */}
          <TabsContent value="account">
            <AccountSettings />
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing">
            <div className="max-w-3xl mx-auto">
              <BillingSetup />
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div >
  );
};

export default StylistDashboard;
