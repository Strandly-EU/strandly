import { useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Scissors, User, Check, AlertCircle } from 'lucide-react';

export const ForceUserTypeSetter = () => {
  const { user } = useUser();
  const [isUpdating, setIsUpdating] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string | null>(null);

  const currentUserType = user?.unsafeMetadata?.userType || user?.publicMetadata?.userType || 'Not set';

  const setUserType = async (userType: 'stylist' | 'client') => {
    if (!user) return;
    
    setIsUpdating(true);
    try {
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: userType
        }
      });
      setLastUpdate(`Successfully set to ${userType}`);
      console.log(`✅ Force set user type to: ${userType}`);
      
      // Force page reload to update the UI
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('❌ Error setting user type:', error);
      setLastUpdate(`Error: ${error}`);
    } finally {
      setIsUpdating(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <Card className="w-full max-w-md mx-auto bg-warm-beige border-strandly-brown/30">
      <CardHeader>
        <CardTitle className="text-cocoa-brown flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          Force User Type Fix
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-sm text-cocoa-brown/80">
          <p><strong>Current User Type:</strong></p>
          <Badge variant={currentUserType === 'stylist' ? 'default' : 'secondary'} className="mt-1">
            {String(currentUserType)}
          </Badge>
        </div>
        
        <div className="text-sm text-cocoa-brown/80">
          <p><strong>User ID:</strong> {user.id}</p>
          <p><strong>Email:</strong> {user.primaryEmailAddress?.emailAddress}</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium text-cocoa-brown">Force Set User Type:</p>
          <div className="flex gap-2">
            <Button
              onClick={() => setUserType('stylist')}
              disabled={isUpdating}
              className="flex-1 bg-strandly-brown text-white hover:bg-strandly-brown/90"
            >
              <Scissors className="h-4 w-4 mr-2" />
              Set as Stylist
            </Button>
            <Button
              onClick={() => setUserType('client')}
              disabled={isUpdating}
              variant="outline"
              className="flex-1 border-strandly-brown text-strandly-brown hover:bg-strandly-brown/10"
            >
              <User className="h-4 w-4 mr-2" />
              Set as Client
            </Button>
          </div>
        </div>

        {lastUpdate && (
          <div className="p-2 bg-green-100 border border-green-400 text-green-700 rounded text-sm">
            <Check className="h-4 w-4 inline mr-1" />
            {lastUpdate}
          </div>
        )}

        {isUpdating && (
          <div className="text-sm text-cocoa-brown/80">
            Updating user type...
          </div>
        )}
      </CardContent>
    </Card>
  );
};
