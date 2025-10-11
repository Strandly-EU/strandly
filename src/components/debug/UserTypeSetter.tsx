import { useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle } from "lucide-react";

const UserTypeSetter = () => {
  const { user } = useUser();
  const [selectedUserType, setSelectedUserType] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleUpdateUserType = async () => {
    if (!user || !selectedUserType) return;

    setIsUpdating(true);
    setUpdateStatus('idle');
    setErrorMessage("");

    try {
      // Update user metadata in Clerk using unsafeMetadata
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          userType: selectedUserType
        }
      });

      setUpdateStatus('success');
      
      // Refresh the page after a short delay to see the changes
      setTimeout(() => {
        window.location.reload();
      }, 2000);

    } catch (error) {
      console.error('Error updating user type:', error);
      setUpdateStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to update user type');
    } finally {
      setIsUpdating(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm">
      <Card className="bg-background border-2 border-primary shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-display">
            Set User Type
          </CardTitle>
          <CardDescription>
            Manually set your user type if it's not detected correctly
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Current User Type:</label>
            <div className="text-sm text-muted-foreground">
              {String(user.publicMetadata?.userType || "Not Set")}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Select New User Type:</label>
            <Select value={selectedUserType} onValueChange={setSelectedUserType}>
              <SelectTrigger>
                <SelectValue placeholder="Choose user type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="stylist">Stylist</SelectItem>
                <SelectItem value="client">Client</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {updateStatus === 'success' && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                User type updated successfully! Page will refresh in a moment.
              </AlertDescription>
            </Alert>
          )}

          {updateStatus === 'error' && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {errorMessage}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={handleUpdateUserType}
            disabled={!selectedUserType || isUpdating}
            className="w-full"
          >
            {isUpdating ? "Updating..." : "Update User Type"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserTypeSetter;
