import React, { useEffect } from 'react';
import { SignIn, useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { Scissors, Users, Calendar, Star } from 'lucide-react';
import SignInErrorBoundary from '@/components/auth/SignInErrorBoundary';
import SignInLoading from '@/components/auth/SignInLoading';
import AccessibilityTest from '@/components/auth/AccessibilityTest';

const ClientSignIn: React.FC = () => {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn) {
      navigate('/discovery');
    }
  }, [isSignedIn, navigate]);

  if (isSignedIn) {
    return <SignInLoading userType="client" message="Redirecting to your dashboard..." />;
  }

  return (
    <SignInErrorBoundary>
      <AccessibilityTest>
        <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-warm-beige via-background to-soft-caramel/20"></div>
        <div className="absolute inset-0 opacity-40" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4C4B0' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8 animate-fade-in">
            {/* Header Section */}
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-warm rounded-full flex items-center justify-center shadow-elegant">
                    <Users className="h-10 w-10 text-primary-foreground" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                    <Star className="h-3 w-3 text-primary-foreground fill-current" />
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl font-display text-foreground">
                  Sign in as Client
                </h1>
                <p className="text-lg text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  Access your favorite stylists and book appointments
                </p>
              </div>
            </div>

            {/* Features Preview */}
            <div className="grid grid-cols-3 gap-4 py-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Scissors className="h-6 w-6 text-primary" />
                </div>
                <p className="text-xs text-muted-foreground font-medium">Find Stylists</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Calendar className="h-6 w-6 text-primary" />
                </div>
                <p className="text-xs text-muted-foreground font-medium">Book Appointments</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto">
                  <Star className="h-6 w-6 text-primary" />
                </div>
                <p className="text-xs text-muted-foreground font-medium">Rate & Review</p>
              </div>
            </div>
            
            {/* Sign In Form */}
            <div className="bg-card/50 backdrop-blur-sm border border-border/30 rounded-2xl p-8 shadow-elegant">
              <SignIn
                afterSignInUrl="/discovery"
                afterSignUpUrl="/discovery"
                appearance={{
                  elements: {
                    rootBox: "mx-auto",
                    card: "bg-transparent border-0 shadow-none",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    formFieldLabel: "text-foreground font-medium text-sm mb-2",
                    formFieldInput: "bg-background/80 border-border/50 rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200",
                    formButtonPrimary: "bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 px-6 rounded-lg transition-all duration-200 shadow-warm hover:shadow-elegant",
                    footerActionText: "text-muted-foreground text-sm",
                    footerActionLink: "text-primary hover:text-primary/80 font-medium transition-colors duration-200",
                    socialButtonsBlockButton: "bg-background/80 border-border/50 text-foreground hover:bg-background transition-all duration-200 rounded-lg py-3",
                    dividerLine: "bg-border/30",
                    dividerText: "text-muted-foreground text-sm",
                    identityPreviewText: "text-foreground",
                    identityPreviewEditButton: "text-primary hover:text-primary/80",
                  },
                  layout: {
                    socialButtonsPlacement: "bottom",
                    showOptionalFields: true
                  }
                }}
              />
            </div>
            
            {/* Alternative Sign In */}
            <div className="text-center space-y-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border/30"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-background text-muted-foreground">or</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <p className="text-muted-foreground">
                  Are you a stylist?{' '}
                  <button
                    onClick={() => navigate('/stylist/sign-in')}
                    className="font-medium text-primary hover:text-primary/80 transition-colors duration-200 underline decoration-2 underline-offset-2"
                  >
                    Sign in here
                  </button>
                </p>
                
                <p className="text-sm text-muted-foreground">
                  New to Strandly?{' '}
                  <button
                    onClick={() => navigate('/signup/client')}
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

export default ClientSignIn;
