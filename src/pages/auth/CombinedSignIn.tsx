import { logger } from '@/utils/logger';

import React, { useEffect, useState } from "react";
import { SignIn, useAuth, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import SignInErrorBoundary from "@/components/auth/SignInErrorBoundary";
import SignInLoading from "@/components/auth/SignInLoading";
import AccessibilityTest from "@/components/auth/AccessibilityTest";
import { UserTypeToggle } from "@/components/auth/UserTypeToggle";
import { useNavigationLock } from "@/hooks/useNavigationLock";

const CombinedSignIn: React.FC = () => {
  const navigate = useNavigate();
  const { isSignedIn, isLoaded: authLoaded } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();
  const [userType, setUserType] = useState<"client" | "stylist" | null>(null);
  const { canNavigate, recordNavigation } = useNavigationLock();

  // Debug: Log Clerk status
  useEffect(() => {
    const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
    console.log('🔍 CombinedSignIn Debug:', {
      clerkKey: clerkKey ? `${clerkKey.substring(0, 20)}...` : 'NOT FOUND',
      authLoaded,
      userLoaded,
      isSignedIn,
      path: window.location.pathname
    });
  }, [authLoaded, userLoaded, isSignedIn]);

  // Detect existing user type from metadata
  useEffect(() => {
    if (user && isSignedIn) {
      const existingUserType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
      if (existingUserType === 'stylist' || existingUserType === 'client') {
        logger.debug(`🔍 CombinedSignIn: Detected existing user type: ${existingUserType}`);
        setUserType(existingUserType);
      } else {
        // Only default to client if no existing user type is found
        logger.debug('🔍 CombinedSignIn: No existing user type found, defaulting to client');
        setUserType("client");
      }
    }
  }, [user, isSignedIn]);

  // Update user metadata when user type changes (only if it's different)
  useEffect(() => {
    const updateUserMetadata = async () => {
      if (user && isSignedIn && userType) {
        const currentUserType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
        if (currentUserType !== userType) {
          try {
            await user.update({
              unsafeMetadata: {
                ...user.unsafeMetadata,
                userType: userType
              }
            });
            logger.debug(`✅ Updated user metadata to: ${userType}`);
          } catch (error) {
            logger.error('❌ Failed to update user metadata:', error);
          }
        } else {
          logger.debug(`✅ User metadata already set to: ${userType}`);
        }
      }
    };

    updateUserMetadata();
  }, [user, userType, isSignedIn]);

  useEffect(() => {
    if (isSignedIn && userType) {
      const redirectUrl =
        userType === "client" ? "/discovery" : "/stylist/dashboard";
      
      // Check if navigation is allowed
      if (canNavigate(redirectUrl)) {
        logger.debug('🧭 CombinedSignIn: Navigating to', redirectUrl);
        recordNavigation(redirectUrl);
        navigate(redirectUrl);
      } else {
        logger.warn('🔒 CombinedSignIn: Navigation blocked by lock');
      }
    }
  }, [isSignedIn, navigate, userType, canNavigate, recordNavigation]);

  if (isSignedIn) {
    return (
      <SignInLoading
        userType={userType || "client"}
        message="Redirecting to your dashboard..."
      />
    );
  }

  const getSignInConfig = () => {
    if (userType === "client") {
      return {
        fallbackRedirectUrl: "/discovery",
        title: "Sign in as Client",
        description: "Access your favorite stylists and book appointments",
        alternativeText: "Are you a stylist?",
        alternativeLink: () => setUserType("stylist"),
        alternativeLinkText: "Sign in here",
      };
    } else {
      // Default to stylist for null or stylist userType
      return {
        fallbackRedirectUrl: "/stylist/dashboard",
        title: "Sign in as Stylist",
        description: "Manage your business and connect with clients",
        alternativeText: "Looking for a stylist?",
        alternativeLink: () => setUserType("client"),
        alternativeLinkText: "Sign in here",
      };
    }
  };

  const config = getSignInConfig();

  return (
    <SignInErrorBoundary>
      <AccessibilityTest>
        <div className="min-h-screen bg-background relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 bg-gradient-to-br from-warm-beige via-background to-soft-caramel/20"></div>
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4C4B0' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            }}
          ></div>

          <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-8 animate-fade-in">
              {/* Dynamic Header for Selected Type */}
              <div className="text-center space-y-3">
                <div className="space-y-3">
                  <h1 className="text-4xl sm:text-5xl font-display text-foreground">
                    {config.title}
                  </h1>
                  <p className="text-lg text-muted-foreground max-w-sm mx-auto leading-relaxed">
                    {config.description}
                  </p>
                </div>
              </div>
              {/* User Type Toggle */}
              <div className="mb-8 px-4 ">
                <UserTypeToggle
                  value={userType || "client"}
                  onChange={setUserType}
                  className=""
                />
              </div>
              {/* Sign In Form */}
              <SignIn
                fallbackRedirectUrl={config.fallbackRedirectUrl}
                appearance={{
                  elements: {
                    rootBox: "mx-auto",
                    card: "bg-transparent border-0 shadow-none",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    formFieldLabel:
                      "text-foreground font-semibold text-sm mb-4 block tracking-wide",
                    formFieldInput:
                      "bg-[#f5f0e8] border-2 border-strandly-brown/50 rounded-xl px-5 py-4 text-foreground placeholder:text-strandly-brown/60 placeholder:font-normal focus:border-strandly-brown focus:ring-4 focus:ring-strandly-brown/15 focus:bg-[#faf8f5] transition-all duration-300 w-full shadow-sm",
                    formButtonPrimary:
                      "bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-4 px-8 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-lg",
                    footerActionText: "text-muted-foreground text-sm",
                    footerActionLink:
                      "text-primary hover:text-primary/80 font-medium transition-colors duration-200",
                    socialButtonsBlockButton:
                      "bg-[#f5f0e8] border-2 border-strandly-brown/50 text-foreground hover:bg-[#f0e8d8] hover:border-strandly-brown/70 transition-all duration-300 rounded-xl py-4 shadow-sm hover:shadow-md hover:-translate-y-0.5",
                    dividerLine: "bg-border/30",
                    dividerText: "text-muted-foreground text-sm",
                    identityPreviewText: "text-foreground",
                    identityPreviewEditButton:
                      "text-primary hover:text-primary/80",
                  },
                  layout: {
                    socialButtonsPlacement: "bottom",
                    showOptionalFields: true,
                  },
                }}
              />

              {/* Alternative Sign In */}
              <div className="text-center space-y-4">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border/30"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-background text-muted-foreground">
                      or
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-muted-foreground">
                    {config.alternativeText}{" "}
                    <button
                      onClick={config.alternativeLink}
                      className="font-medium text-primary hover:text-primary/80 transition-colors duration-200 underline decoration-2 "
                    >
                      {config.alternativeLinkText}
                    </button>
                  </p>

                  <p className="text-sm text-muted-foreground">
                    New to Strandly?{" "}
                    <button
                      onClick={() => navigate("/signup")}
                      className="font-medium text-primary hover:text-primary/80 transition-colors duration-200"
                    >
                      Create an account
                    </button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AccessibilityTest>
    </SignInErrorBoundary>
  );
};

export default CombinedSignIn;
