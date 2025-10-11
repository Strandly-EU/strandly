import React, { useEffect } from 'react';
import { SignIn, useAuth } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

const StylistSignIn: React.FC = () => {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn) {
      navigate('/stylist/dashboard');
    }
  }, [isSignedIn, navigate]);

  if (isSignedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-display text-foreground">
            Sign in as Stylist
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Manage your business and connect with clients
          </p>
        </div>
        
        <SignIn
          afterSignInUrl="/stylist/dashboard"
          afterSignUpUrl="/stylist/onboarding"
          appearance={{
            elements: {
              rootBox: "mx-auto",
              card: "bg-background border border-[#6B3F1D]/30 shadow-warm",
            }
          }}
        />
        
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Looking for a stylist?{' '}
            <button
              onClick={() => navigate('/client/sign-in')}
              className="font-medium text-[#6B3F1D] hover:text-[#6B3F1D]/80"
            >
              Sign in here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default StylistSignIn;
