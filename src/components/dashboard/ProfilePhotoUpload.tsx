import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  User, 
  Camera, 
  X, 
  Loader2
} from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUser } from '@clerk/clerk-react';
import { robustDirectusApi } from '@/lib/robust-directus-api';

interface ProfilePhotoUploadProps {
  currentImage?: string;
  onImageUpdate: (imageUrl: string | null) => void;
  isOnline?: boolean;
  onOnlineToggle?: (isOnline: boolean) => void;
  isUpdating?: boolean;
  userName?: string;
  userEmail?: string;
  userBio?: string;
}

export const ProfilePhotoUpload: React.FC<ProfilePhotoUploadProps> = ({
  currentImage,
  onImageUpdate,
  isOnline = false,
  onOnlineToggle,
  isUpdating = false,
  userName,
  userEmail,
  userBio
}) => {
  const { user } = useUser();
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showSuccess, showError } = useToastSimple();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('🔄 File selected:', event.target.files);
    const file = event.target.files?.[0];
    if (!file) {
      console.log('❌ No file selected');
      return;
    }

    console.log('📁 File details:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    // Validate file type
    if (!file.type.startsWith('image/')) {
      console.log('❌ Invalid file type:', file.type);
      showError('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      console.log('❌ File too large:', file.size);
      showError('Image size must be less than 5MB');
      return;
    }

    console.log('✅ File validation passed, starting upload...');

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to Directus
    uploadImage(file);
  };

  const uploadImage = async (file: File) => {
    setIsUploading(true);
    
    try {
      console.log('🔄 Starting image upload...', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
      });

      // Use robust API for image upload
      const result = await robustDirectusApi.uploadImage(file, 'profile');
      
      if (result.error) {
        throw new Error(result.error);
      }

      console.log('✅ Image uploaded successfully:', result.image);
      
      // Update the stylist profile with the new cover image
      await updateStylistCoverImage(result.image.id);
      
      // Construct the full image URL for the parent component
      const imageUrl = `${import.meta.env.VITE_DIRECTUS_URL}/assets/${result.image.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`;
      onImageUpdate(imageUrl);
      showSuccess('Profile photo updated successfully!');
    } catch (error) {
      console.error('❌ Failed to upload image:', error);
      showError(`Failed to upload profile photo: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setPreviewUrl(null);
    } finally {
      setIsUploading(false);
    }
  };

  const updateStylistCoverImage = async (imageId: string | null) => {
    try {
      console.log('🔄 Updating stylist cover image...', {
        imageId,
        userId: user?.id,
      });

      if (!user || !user.id) {
        throw new Error('User not found');
      }

      if (!imageId) {
        throw new Error('Image ID not provided');
      }

      // Use robust API to update stylist cover image
      const result = await robustDirectusApi.updateStylistCoverImage(user.id!, imageId);

      if (result.error) {
        throw new Error(result.error);
      }

      console.log('✅ Stylist cover image updated successfully');

      // Also update the user profile with the same image for consistency
      try {
        const userProfileResult = await robustDirectusApi.getUserByClerkId(user.id!);
        if (userProfileResult.user && userProfileResult.user.id) {
          await robustDirectusApi.updateUserProfile(userProfileResult.user.id, {
            profile_picture: imageId
          });
          console.log('✅ User profile also updated with cover image');
        }
      } catch (userProfileError) {
        console.warn('⚠️ Failed to update user profile, but stylist profile was updated:', userProfileError);
      }

    } catch (error) {
      console.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  };

  const handleRemoveImage = async () => {
    try {
      console.log('🗑️ Removing profile photo...');
      
      // Update the stylist profile to remove cover image
      await updateStylistCoverImage(null);
      onImageUpdate(null);
      setPreviewUrl(null);
      showSuccess('Profile photo removed successfully!');
    } catch (error) {
      console.error('❌ Failed to remove image:', error);
      showError('Failed to remove profile photo. Please try again.');
    }
  };

  const handleOnlineToggle = () => {
    if (onOnlineToggle) {
      onOnlineToggle(!isOnline);
    }
  };

  const displayImage = previewUrl || currentImage;

  return (
    <Card className="bg-background border-strandly-brown/30 shadow-warm">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-6">
          {/* Profile Photo */}
          <div className="flex-shrink-0">
            <div className="relative">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-strandly-brown/10 border-4 border-strandly-brown/20 flex items-center justify-center overflow-hidden">
                {displayImage ? (
                  <img
                    src={previewUrl || displayImage}
                    alt="Profile"
                    className="w-full h-full object-cover rounded-full"
                    onError={(e) => {
                      console.error('❌ Failed to load profile image:', displayImage);
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-strandly-brown/20 rounded-full flex items-center justify-center">
                    <User className="w-12 h-12 sm:w-16 sm:h-16 text-strandly-brown/60" />
                  </div>
                )}
              </div>
              
              {/* Online Status Indicator */}
              <div 
                className={`absolute -bottom-1 -right-1 w-6 h-6 border-2 border-background rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  isOnline ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-400 hover:bg-gray-500'
                }`}
                onClick={handleOnlineToggle}
                title={isOnline ? 'Click to go offline' : 'Click to go online'}
              >
                <div className="w-2 h-2 bg-white rounded-full"></div>
              </div>
            </div>
          </div>

          {/* Profile Information and Actions */}
          <div className="flex-1 min-w-0">
            <div className="space-y-4">
              {/* User Information */}
              <div className="space-y-2">
                <h3 className="text-xl font-display font-bold text-cocoa-brown">
                  {userName || 'Stylist Name'}
                </h3>
                <p className="text-sm font-semibold text-cocoa-brown">
                  {userEmail || 'stylist@example.com'}
                </p>
                {userBio && (
                  <p className="text-sm text-cocoa-brown leading-relaxed">
                    {userBio}
                  </p>
                )}
                {!userBio && (
                  <p className="text-sm text-cocoa-brown/70 italic">
                    Add your bio to tell clients about yourself and your expertise
                  </p>
                )}
              </div>

              {/* Upload Actions - Smaller Button */}
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    console.log('🔄 Change Photo button clicked');
                    console.log('📁 File input ref:', fileInputRef.current);
                    fileInputRef.current?.click();
                  }}
                  disabled={isUploading || isUpdating}
                  size="sm"
                  className="bg-strandly-brown hover:bg-strandly-brown/90 text-white flex items-center gap-2 text-xs px-3 py-1.5"
                >
                  {isUploading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  {isUploading ? 'Uploading...' : 'Change Photo'}
                </Button>

                {displayImage && (
                  <Button
                    onClick={handleRemoveImage}
                    disabled={isUploading || isUpdating}
                    variant="outline"
                    size="sm"
                    className="border-red-300 text-red-600 hover:bg-red-50 flex items-center gap-2 text-xs px-3 py-1.5"
                  >
                    <X className="w-3 h-3" />
                    Remove
                  </Button>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {/* Online Status */}
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                <span className="text-sm text-muted-foreground">
                  {isOnline ? 'Online - Available for bookings' : 'Offline - Not available'}
                </span>
              </div>

              {/* Upload Guidelines */}
              <div className="text-xs text-muted-foreground">
                <p>• Supported formats: JPG, PNG, GIF</p>
                <p>• Maximum file size: 5MB</p>
                <p>• Recommended size: 400x400px or larger</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
