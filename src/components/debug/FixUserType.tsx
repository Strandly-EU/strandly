import React, { useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Loader2, User } from 'lucide-react';

export const FixUserType: React.FC = () => {
  const { user } = useUser();
  const [isFixing, setIsFixing] = useState(false);
  const [fixStatus, setFixStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [currentUserType, setCurrentUserType] = useState<string | null>(null);

  React.useEffect(() => {
    if (user) {
      const userType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
      setCurrentUserType(userType ? String(userType) : 'not set');
    }
  }, [user]);

  const fixToStylist = async () => {
    if (!user) return;

    setIsFixing(true);
    setFixStatus('idle');

    try {
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: 'stylist',
          user_type: 'stylist'
        }
      });

      // Also update localStorage
      localStorage.setItem('user_type', 'stylist');
      
      setCurrentUserType('stylist');
      setFixStatus('success');
      
      // Reload the page to apply changes
      setTimeout(() => {
        window.location.reload();
      }, 2000);
      
    } catch (error) {
      console.error('Failed to fix user type:', error);
      setFixStatus('error');
    } finally {
      setIsFixing(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Fix User Type
        </CardTitle>
        <CardDescription>
          Current user type: <strong>{currentUserType}</strong>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentUserType === 'client' && (
          <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-md">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <span className="text-sm text-orange-800">
              Your account is detected as a client. Click below to fix it.
            </span>
          </div>
        )}

        {fixStatus === 'success' && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-md">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-800">
              User type fixed! Page will reload in 2 seconds...
            </span>
          </div>
        )}

        {fixStatus === 'error' && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-800">
              Failed to fix user type. Please try again.
            </span>
          </div>
        )}

        <Button
          onClick={fixToStylist}
          disabled={isFixing || currentUserType === 'stylist'}
          className="w-full"
          variant="default"
        >
          {isFixing ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Fixing...
            </>
          ) : (
            <>
              <User className="h-4 w-4 mr-2" />
              Fix to Stylist
            </>
          )}
        </Button>

        {currentUserType === 'stylist' && (
          <p className="text-sm text-green-600 text-center">
            ✅ Your account is correctly set as a stylist!
          </p>
        )}
      </CardContent>
    </Card>
  );
};
