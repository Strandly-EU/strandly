import { useUser } from "@clerk/clerk-react";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshCw, User, Settings } from "lucide-react";

const UserTypeDebugger = () => {
  const { user: clerkUser, isSignedIn: clerkSignedIn } = useUser();
  const { user: appUser } = useUnifiedAuth();

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleGoToStylistProfile = () => {
    window.location.href = '/edit-stylist-profile';
  };

  const handleGoToClientProfile = () => {
    window.location.href = '/edit-client-profile';
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md">
      <Card className="bg-background border-2 border-primary shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-display flex items-center gap-2">
            <Settings className="h-5 w-5" />
            User Type Debugger
          </CardTitle>
          <CardDescription>
            Debug information for user type detection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Clerk User Info */}
          <div>
            <h4 className="font-medium text-sm mb-2">Clerk User Info</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span>Signed In:</span>
                <Badge variant={clerkSignedIn ? "default" : "secondary"}>
                  {clerkSignedIn ? "Yes" : "No"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>User ID:</span>
                <span className="font-mono text-xs">{clerkUser?.id || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span>Email:</span>
                <span className="font-mono text-xs">{clerkUser?.emailAddresses?.[0]?.emailAddress || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span>User Type:</span>
                <Badge variant={clerkUser?.publicMetadata?.userType === 'stylist' ? "default" : 
                           clerkUser?.publicMetadata?.userType === 'client' ? "secondary" : "outline"}>
                  {clerkUser?.publicMetadata?.userType || "Not Set"}
                </Badge>
              </div>
            </div>
          </div>

          {/* App User Info */}
          <div>
            <h4 className="font-medium text-sm mb-2">App User Info</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span>User ID:</span>
                <span className="font-mono text-xs">{appUser?.id || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span>Email:</span>
                <span className="font-mono text-xs">{appUser?.email || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span>User Type:</span>
                <Badge variant={appUser?.userType === 'stylist' ? "default" : 
                           appUser?.userType === 'client' ? "secondary" : "outline"}>
                  {appUser?.userType || "Not Set"}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>Name:</span>
                <span className="font-mono text-xs">{appUser?.firstName} {appUser?.lastName}</span>
              </div>
            </div>
          </div>

          {/* Metadata Debug */}
          <div>
            <h4 className="font-medium text-sm mb-2">Clerk Metadata</h4>
            <div className="space-y-2 text-xs">
              <div>
                <span className="font-medium">Public Metadata:</span>
                <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
                  {JSON.stringify(clerkUser?.publicMetadata, null, 2)}
                </pre>
              </div>
              <div>
                <span className="font-medium">Private Metadata:</span>
                <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
                  {JSON.stringify(clerkUser?.privateMetadata, null, 2)}
                </pre>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <Button 
              onClick={handleRefresh}
              variant="outline" 
              size="sm"
              className="flex-1"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            <Button 
              onClick={handleGoToStylistProfile}
              variant="default" 
              size="sm"
              className="flex-1"
            >
              <User className="h-4 w-4 mr-1" />
              Stylist Profile
            </Button>
            <Button 
              onClick={handleGoToClientProfile}
              variant="secondary" 
              size="sm"
              className="flex-1"
            >
              <User className="h-4 w-4 mr-1" />
              Client Profile
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserTypeDebugger;
