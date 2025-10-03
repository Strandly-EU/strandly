import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Home, LogIn, ArrowLeft } from "lucide-react";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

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
