import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useUser } from "@clerk/clerk-react";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Home, LogIn, ArrowLeft, User, Settings } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isSignedIn } = useUser();
  const { user: unifiedUser, isLoading } = useUnifiedAuth();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
    
    // Auto-redirect stylists to dashboard if they hit a 404
    if (!isLoading && unifiedUser?.user_type === 'stylist') {
      console.log('🔄 NotFound: Auto-redirecting stylist to dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }
    
    // Check localStorage as fallback
    const localStorageUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
    if (!isLoading && localStorageUserType === 'stylist') {
      console.log('🔄 NotFound: Auto-redirecting stylist to dashboard (localStorage fallback)');
      navigate('/dashboard', { replace: true });
      return;
    }
  }, [location.pathname, unifiedUser, isLoading, navigate]);

  // Check if this is an authentication-related route
  const isAuthRoute = location.pathname.includes('/login') || 
                      location.pathname.includes('/auth') || 
                      location.pathname.includes('/callback') ||
                      location.pathname.includes('/sso');

  const handleGoHome = () => {
    navigate('/', { replace: true });
  };

  const handleGoLogin = () => {
    navigate('/login', { replace: true });
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleGoToProfile = () => {
    // Debug logging
    console.log('🔍 NotFound Profile Debug Info:');
    console.log('  - Is Signed In:', isSignedIn);
    console.log('  - User:', user);
    console.log('  - Unified User:', unifiedUser);
    console.log('  - Public Metadata:', user?.publicMetadata);
    console.log('  - Unsafe Metadata:', user?.unsafeMetadata);
    console.log('  - User Type:', user?.unsafeMetadata?.userType);
    
    if (isSignedIn && (user?.unsafeMetadata?.userType === 'stylist' || user?.unsafeMetadata?.userType === 'client')) {
      console.log(`  → Redirecting to profile edit page for ${user?.unsafeMetadata?.userType}`);
      navigate('/profile/edit', { replace: true });
    } else {
      console.log('  → No user type detected, redirecting to home');
      navigate('/', { replace: true });
    }
  };

  const handleGoToDashboard = () => {
    console.log('🔄 NotFound: Redirecting to dashboard');
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
          </div>
          <CardTitle className="text-2xl font-display font-bold text-foreground">
            Page Not Found
          </CardTitle>
          <CardDescription className="text-base">
            {isAuthRoute 
              ? "The authentication page you're looking for doesn't exist or has been moved."
              : "The page you're looking for doesn't exist or has been moved."
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAuthRoute && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                If you were trying to sign in, please use the login page instead.
              </AlertDescription>
            </Alert>
          )}
          
          <div className="flex flex-col gap-3">
            {isAuthRoute && (
              <Button 
                onClick={handleGoLogin}
                variant="default"
                size="lg"
                className="w-full"
              >
                <LogIn className="mr-2 h-4 w-4" />
                Go to Login
              </Button>
            )}
            
            {(isSignedIn && (unifiedUser?.user_type === 'stylist' || localStorage.getItem('user_type') === 'stylist')) && (
              <Button 
                onClick={handleGoToDashboard}
                variant="default"
                size="lg"
                className="w-full"
              >
                <Settings className="mr-2 h-4 w-4" />
                Go to Dashboard
              </Button>
            )}
            
            {isSignedIn && (
              <Button 
                onClick={handleGoToProfile}
                variant="default"
                size="lg"
                className="w-full"
              >
                <User className="mr-2 h-4 w-4" />
                Go to Profile
              </Button>
            )}
            
            <Button 
              onClick={handleGoHome}
              variant="secondary"
              size="lg"
              className="w-full"
            >
              <Home className="mr-2 h-4 w-4" />
              Go to Home
            </Button>
            
            <Button 
              onClick={handleGoBack}
              variant="outline"
              size="lg"
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Go Back
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NotFound;
