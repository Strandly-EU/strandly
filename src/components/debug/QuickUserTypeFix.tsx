import { useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle, Scissors } from "lucide-react";

const QuickUserTypeFix = () => {
  const { user } = useUser();
  const [isFixing, setIsFixing] = useState(false);
  const [fixStatus, setFixStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleFixUserType = async () => {
    if (!user) return;

    setIsFixing(true);
    setFixStatus('idle');
    setErrorMessage("");

    try {
      console.log('🔧 Manually fixing user type to stylist...');
      
      // Update user metadata in Clerk using the correct method
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: 'stylist'
        }
      });

      setFixStatus('success');
      console.log('✅ Successfully set user type to stylist');
      
      // Redirect to stylist profile after a short delay
      setTimeout(() => {
        window.location.href = '/edit-stylist-profile';
      }, 2000);

    } catch (error) {
      console.error('❌ Error fixing user type:', error);
      setFixStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to fix user type');
    } finally {
      setIsFixing(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="fixed top-4 left-4 z-50 max-w-sm">
      <Card className="bg-background border-2 border-primary shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-display flex items-center gap-2">
            <Scissors className="h-5 w-5" />
            Quick Fix for Stylist
          </CardTitle>
          <CardDescription>
            Fix your user type to stylist and redirect to stylist profile
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p><strong>Current Issue:</strong> You're detected as a client but should be a stylist.</p>
            <p><strong>This will:</strong> Set your user type to "stylist" and redirect you to the stylist profile page.</p>
          </div>

          {fixStatus === 'success' && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                User type fixed! Redirecting to stylist profile...
              </AlertDescription>
            </Alert>
          )}

          {fixStatus === 'error' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {errorMessage}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={handleFixUserType}
            disabled={isFixing}
            className="w-full bg-strandly-brown hover:bg-strandly-brown/90"
          >
            {isFixing ? "Fixing..." : "Fix My User Type → Stylist"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default QuickUserTypeFix;
