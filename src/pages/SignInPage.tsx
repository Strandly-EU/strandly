import { SignIn } from '@clerk/clerk-react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';

const SignInPage = () => {
  const { user, isLoading } = useUnifiedAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // If user is already authenticated, redirect them appropriately
    if (!isLoading && user) {
      console.log('🔐 SignInPage: User already authenticated, redirecting...', { userType: user.user_type });
      
      // Check multiple sources for user type
      const localStorageUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
      const hasStylistData = localStorage.getItem('stylistDataSynced') || localStorage.getItem('stylistOnboardingData');
      
      let finalUserType = user.user_type || localStorageUserType;
      
      // If no user type, check for stylist data
      if (!finalUserType && hasStylistData) {
        console.log('🎯 SignInPage: Found stylist data, setting user type to stylist');
        localStorage.setItem('user_type', 'stylist');
        finalUserType = 'stylist';
      }
      
      // If still no user type, default to client
      if (!finalUserType) {
        console.log('👤 SignInPage: No user type found, defaulting to client');
        localStorage.setItem('user_type', 'client');
        finalUserType = 'client';
      }
      
      if (finalUserType === 'stylist') {
        console.log('🔐 SignInPage: Redirecting stylist to dashboard');
        navigate('/dashboard', { replace: true });
      } else {
        console.log('🔐 SignInPage: Redirecting client to home');
        navigate('/', { replace: true });
      }
    }
  }, [user, isLoading, navigate]);

  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-50">
            <div className="flex flex-col items-center space-y-4">
              <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-foreground/80 font-body">Verifying access...</p>
            </div>
          </div>
        )}
        <SignIn 
          path="/sign-in" 
          routing="path"
          signUpUrl="/sign-up"
          redirectUrl={user?.user_type === 'stylist' ? '/dashboard' : '/'}
          appearance={{
            elements: {
              rootBox: "w-full max-w-md",
              card: "bg-background border border-border/30 rounded-lg shadow-none",
              headerTitle: "font-display text-3xl text-foreground",
              headerSubtitle: "font-body text-foreground/80",
              formFieldLabel: "font-body text-foreground/80",
              formFieldInput: "bg-background border-border/30 rounded-md focus:border-primary focus:ring-primary",
              formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90",
              footerActionText: "text-foreground/80",
              footerActionLink: "text-primary hover:text-primary/90",
              socialButtonsBlockButton: "bg-white text-foreground border-border/30 hover:bg-gray-100",
            },
            layout: {
              socialButtonsPlacement: "bottom"
            }
          }}
        />
      </div>
    </div>
  );
};

export default SignInPage;
