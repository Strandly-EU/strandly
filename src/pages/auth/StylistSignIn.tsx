import React, { useEffect } from 'react';
import { SignIn, useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import SignInErrorBoundary from '@/components/auth/SignInErrorBoundary';
import SignInLoading from '@/components/auth/SignInLoading';
import AccessibilityTest from '@/components/auth/AccessibilityTest';

const StylistSignIn: React.FC = () => {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn) {
      navigate('/stylist/dashboard');
    }
  }, [isSignedIn, navigate]);

  if (isSignedIn) {
    return <SignInLoading userType="stylist" message="Redirecting to your dashboard..." />;
  }

  return (
    <SignInErrorBoundary>
      <AccessibilityTest>
        {/* Removed outer box: stripped .min-h-screen, bg, pattern background, and centering wrappers */}
        <div className="max-w-md w-full mx-auto my-16 space-y-8 animate-fade-in">
          {/* Header Section */}
          <div className="text-center space-y-6">
            <div className="space-y-3">
              <h1 className="text-4xl sm:text-5xl font-display text-foreground">
                Sign in as Stylist
              </h1>
              <p className="text-lg text-muted-foreground max-w-sm mx-auto leading-relaxed">
                Manage your business and connect with clients
              </p>
            </div>
          </div>

          {/* Sign In Form */}
          <SignIn
            afterSignInUrl="/stylist/dashboard"
            afterSignUpUrl="/onboarding/stylist/personal"
            appearance={{
              elements: {
                rootBox: "mx-auto",
                card: "bg-transparent border-0 shadow-none",
                headerTitle: "hidden",
                headerSubtitle: "hidden",
                formFieldLabel:
                  "text-foreground font-semibold text-sm mb-4 block tracking-wide",
                formFieldInput:
                  "bg-[#f5f0e8] border-2 border-[#6B3F1D]/50 rounded-xl px-5 py-4 text-foreground placeholder:text-[#6B3F1D]/60 placeholder:font-normal focus:border-[#6B3F1D] focus:ring-4 focus:ring-[#6B3F1D]/15 focus:bg-[#faf8f5] transition-all duration-300 w-full shadow-sm",
                formButtonPrimary:
                  "bg-primary hover:bg-primary/90 text-primary-foreground font-semibold py-4 px-8 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 text-lg",
                footerActionText: "text-muted-foreground text-sm",
                footerActionLink:
                  "text-primary hover:text-primary/80 font-medium transition-colors duration-200",
                socialButtonsBlockButton:
                  "bg-[#f5f0e8] border-2 border-[#6B3F1D]/50 text-foreground hover:bg-[#f0e8d8] hover:border-[#6B3F1D]/70 transition-all duration-300 rounded-xl py-4 shadow-sm hover:shadow-md hover:-translate-y-0.5",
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
                Looking for a stylist?{" "}
                <button
                  onClick={() => navigate("/client/sign-in")}
                  className="font-medium text-primary hover:text-primary/80 transition-colors duration-200 underline decoration-2 underline-offset-2"
                >
                  Sign in here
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
      </AccessibilityTest>
    </SignInErrorBoundary>
  );
};

export default StylistSignIn;
