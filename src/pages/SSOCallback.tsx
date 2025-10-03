import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const SSOCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isSignedIn, isLoaded } = useUser();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    const handleSSOCallback = async () => {
      try {
        // Wait for Clerk to load
        if (!isLoaded) {
          return;
        }

        // Check if user is signed in after SSO callback
        if (isSignedIn) {
          setStatus('success');
          // Redirect to home after successful authentication
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 2000);
        } else {
          // Check for error parameters in URL
          const error = searchParams.get('error');
          const errorDescription = searchParams.get('error_description');
          
          if (error) {
            setStatus('error');
            setErrorMessage(errorDescription || error || 'Authentication failed');
          } else {
            setStatus('error');
            setErrorMessage('Authentication was not completed successfully');
          }
        }
      } catch (err) {
        console.error('SSO Callback Error:', err);
        setStatus('error');
        setErrorMessage('An unexpected error occurred during authentication');
      }
    };

    handleSSOCallback();
  }, [isSignedIn, isLoaded, navigate, searchParams]);

  const handleRetry = () => {
    navigate('/login', { replace: true });
  };

  const handleGoHome = () => {
    navigate('/', { replace: true });
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
            <h2 className="text-xl font-display font-semibold text-foreground mb-2">
              Completing Authentication
            </h2>
            <p className="text-center text-muted-foreground">
              Please wait while we complete your sign-in process...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            <CardTitle className="text-2xl font-display font-bold text-foreground">
              Welcome Back!
            </CardTitle>
            <CardDescription className="text-base">
              You have been successfully signed in. Redirecting you to the home page...
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Button 
              onClick={handleGoHome}
              variant="default"
              size="lg"
              className="w-full"
            >
              Go to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
          </div>
          <CardTitle className="text-2xl font-display font-bold text-foreground">
            Authentication Failed
          </CardTitle>
          <CardDescription className="text-base">
            We encountered an issue while signing you in.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {errorMessage}
            </AlertDescription>
          </Alert>
          
          <div className="flex flex-col gap-3">
            <Button 
              onClick={handleRetry}
              variant="default"
              size="lg"
              className="w-full"
            >
              Try Again
            </Button>
            <Button 
              onClick={handleGoHome}
              variant="secondary"
              size="lg"
              className="w-full"
            >
              Go to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SSOCallback;
