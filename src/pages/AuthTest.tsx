import React from 'react';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

const AuthTest: React.FC = () => {
  const { user, isLoaded, isSignedIn } = useUser();
  const navigate = useNavigate();

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground mt-4">Loading authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="container mx-auto max-w-4xl">
        <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
          <CardHeader>
            <CardTitle className="text-2xl font-display font-semibold text-foreground">
              Authentication Test Page
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h3 className="text-lg font-display font-semibold text-foreground">Authentication Status</h3>
                <div className="space-y-2">
                  <p className="text-sm">
                    <span className="font-medium">Is Loaded:</span> 
                    <span className={`ml-2 px-2 py-1 rounded text-xs ${isLoaded ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {isLoaded ? 'Yes' : 'No'}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Is Signed In:</span> 
                    <span className={`ml-2 px-2 py-1 rounded text-xs ${isSignedIn ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {isSignedIn ? 'Yes' : 'No'}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">User ID:</span> 
                    <span className="ml-2 font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                      {user?.id || 'None'}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">User Type:</span> 
                    <span className="ml-2 px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                      {user?.publicMetadata?.userType as string || 'Not set'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-display font-semibold text-foreground">User Information</h3>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">First Name:</span> {user?.firstName || 'None'}</p>
                  <p><span className="font-medium">Last Name:</span> {user?.lastName || 'None'}</p>
                  <p><span className="font-medium">Email:</span> {user?.emailAddresses?.[0]?.emailAddress || 'None'}</p>
                  <p><span className="font-medium">Created:</span> {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'None'}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-display font-semibold text-foreground">Public Metadata</h3>
              <pre className="text-xs bg-gray-100 p-3 rounded overflow-auto">
                {JSON.stringify(user?.publicMetadata, null, 2)}
              </pre>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-display font-semibold text-foreground">Actions</h3>
              <div className="flex flex-wrap gap-4">
                <Button 
                  onClick={() => navigate('/login')}
                  variant="outline"
                >
                  Go to Login
                </Button>
                <Button 
                  onClick={() => navigate('/sign-up')}
                  variant="outline"
                >
                  Go to Sign Up
                </Button>
                <Button 
                  onClick={() => navigate('/dashboard')}
                  variant="default"
                >
                  Go to Dashboard
                </Button>
                <Button 
                  onClick={() => navigate('/')}
                  variant="outline"
                >
                  Go to Home
                </Button>
              </div>
            </div>

            {isSignedIn && (
              <div className="space-y-4">
                <h3 className="text-lg font-display font-semibold text-foreground">Stylist Redirect Test</h3>
                <p className="text-sm text-muted-foreground">
                  If you are a stylist, clicking the button below should redirect you to the dashboard.
                </p>
                <Button 
                  onClick={() => {
                    const userType = user?.publicMetadata?.userType as string;
                    if (userType === 'stylist') {
                      navigate('/dashboard');
                    } else {
                      alert('You are not a stylist user type');
                    }
                  }}
                  variant="hero"
                >
                  Test Stylist Redirect
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuthTest;

