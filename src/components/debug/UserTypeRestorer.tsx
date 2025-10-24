import React, { useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

export const UserTypeRestorer: React.FC = () => {
  const { user } = useUser();
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [currentUserType, setCurrentUserType] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      const userType = user.unsafeMetadata?.userType || user.publicMetadata?.userType;
      setCurrentUserType(userType ? String(userType) : 'not set');
    }
  }, [user]);

  const restoreStylistType = async () => {
    if (!user) return;

    setIsUpdating(true);
    setUpdateStatus('idle');

    try {
      // Update user metadata to stylist
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: 'stylist',
          user_type: 'stylist'
        }
      });

      // Also update localStorage
      localStorage.setItem('user_type', 'stylist');

      console.log('✅ User type restored to stylist');
      setUpdateStatus('success');
      setCurrentUserType('stylist');

      // Refresh the page after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 2000);

    } catch (error) {
      console.error('❌ Failed to restore user type:', error);
      setUpdateStatus('error');
    } finally {
      setIsUpdating(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-orange-500" />
          User Type Issue Detected
        </CardTitle>
        <CardDescription>
          Your account has been detected as a client instead of a stylist. This is preventing access to the stylist dashboard.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium">Current User Type:</p>
          <p className="text-sm text-muted-foreground">{currentUserType || 'Loading...'}</p>
        </div>

        {updateStatus === 'success' && (
          <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-800">User type restored successfully! Refreshing page...</span>
          </div>
        )}

        {updateStatus === 'error' && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <span className="text-sm text-red-800">Failed to restore user type. Please try again.</span>
          </div>
        )}

        <Button 
          onClick={restoreStylistType} 
          disabled={isUpdating}
          className="w-full"
        >
          {isUpdating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Restoring...
            </>
          ) : (
            'Restore to Stylist'
          )}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          This will update your Clerk metadata and localStorage to restore stylist access.
        </p>
      </CardContent>
    </Card>
  );
};
