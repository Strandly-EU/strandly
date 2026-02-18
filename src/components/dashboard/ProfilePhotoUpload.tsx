import { logger } from '@/utils/logger';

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
import { ImageUploadService } from '@/lib/image-upload-service';
import { useImageValidation } from '@/hooks/useImageValidation';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { getDirectusAssetUrl } from '@/lib/directus-blog';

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

  // Image validation
  const profileValidation = useImageValidation({
    maxSize: 5 * 1024 * 1024, // 5MB
    maxWidth: 2000,
    maxHeight: 2000,
    aspectRatio: 1 // Square aspect ratio for profile photos
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    logger.debug('🔄 File selected:', event.target.files);
    const file = event.target.files?.[0];
    if (!file) {
      logger.debug('❌ No file selected');
      return;
    }

    logger.debug('📁 File details:', {
      name: file.name,
      type: file.type,
      size: file.size
    });

    // Validate file
    const isValid = await profileValidation.validateFile(file);
    if (!isValid) {
      profileValidation.errors.forEach(err => showError(err.message));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    logger.debug('✅ File validation passed, creating preview...');

    // Create preview
    const preview = URL.createObjectURL(file);
    setPreviewUrl(preview);

    // Upload to Directus with optimization
    uploadImage(file);
  };

  const uploadImage = async (file: File) => {
    setIsUploading(true);
    
    try {
      logger.debug('🔄 Starting optimized image upload...', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
      });

      // Use ImageUploadService for optimized upload
      const result = await ImageUploadService.uploadImage(file, { type: 'profile' });
      
      logger.debug('✅ Image uploaded successfully:', result);
      
      // Update the stylist profile with the new cover image
      await updateStylistCoverImage(result.id);
      
      // Wait a bit for Directus to process the update
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Clear preview URL so we use the actual image from server after refetch
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      
      // Pass the image ID (not URL) so the dashboard can refetch properly
      // The URL will be generated from the ID after refetch
      onImageUpdate(result.id);
      showSuccess('Profile photo updated successfully!');
    } catch (error) {
      logger.error('❌ Failed to upload image:', error);
      const rawMessage = error instanceof Error ? error.message : 'Unknown error';
      // Make the error message more user-friendly
      let userMessage = rawMessage;
      if (rawMessage.includes('storage service') || rawMessage.includes('Service "files"') || rawMessage.includes("Couldn't save file")) {
        userMessage = 'Image storage is temporarily unavailable. Please try again in a few minutes.';
      } else if (rawMessage.includes('Failed to fetch') || rawMessage.includes('NetworkError')) {
        userMessage = 'Network error. Please check your internet connection and try again.';
      }
      showError(`Failed to update cover image`, userMessage);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
    } finally {
      setIsUploading(false);
    }
  };

  const updateStylistCoverImage = async (imageId: string | null) => {
    try {
      logger.debug('🔄 Updating stylist cover image...', {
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
      logger.debug('📤 Calling robustDirectusApi.updateStylistCoverImage...', { userId: user.id!, imageId });
      const result = await robustDirectusApi.updateStylistCoverImage(user.id!, imageId);

      logger.debug('📥 updateStylistCoverImage result:', {
        success: result.success,
        error: result.error,
        hasError: !!result.error
      });

      if (result.error || !result.success) {
        const errorMessage = result.error || 'Failed to update cover image';
        logger.error('❌ updateStylistCoverImage failed:', errorMessage);
        throw new Error(errorMessage);
      }

      logger.debug('✅ Stylist cover image updated successfully');

      // Also update the user profile with the same image for consistency
      try {
        const userProfileResult = await robustDirectusApi.getUserByClerkId(user.id!);
        if (userProfileResult.user && userProfileResult.user.id) {
          await robustDirectusApi.updateUserProfile(userProfileResult.user.id, {
            profile_picture: imageId
          });
          logger.debug('✅ User profile also updated with cover image');
        }
      } catch (userProfileError) {
        logger.warn('⚠️ Failed to update user profile, but stylist profile was updated:', userProfileError);
      }

    } catch (error) {
      logger.error('❌ Failed to update stylist profile:', error);
      throw error;
    }
  };

  const handleRemoveImage = async () => {
    try {
      logger.debug('🗑️ Removing profile photo...');
      
      // Update the stylist profile to remove cover image
      await updateStylistCoverImage(null);
      onImageUpdate(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(null);
      showSuccess('Profile photo removed successfully!');
    } catch (error) {
      logger.error('❌ Failed to remove image:', error);
      showError('Failed to remove profile photo. Please try again.');
    }
  };

  const handleOnlineToggle = () => {
    if (onOnlineToggle) {
      onOnlineToggle(!isOnline);
    }
  };

  // Handle image display: preview URL takes priority, then currentImage (which could be ID or URL)
  let imageUrl: string | null = null;
  
  if (previewUrl) {
    // Use preview URL directly if available (blob URL from file selection)
    imageUrl = previewUrl;
  } else if (currentImage) {
    // Check if currentImage is already a URL (http, https, or blob)
    if (typeof currentImage === 'string' && (
      currentImage.startsWith('http://') || 
      currentImage.startsWith('https://') || 
      currentImage.startsWith('blob:')
    )) {
      // Use currentImage directly if it's already a URL
      imageUrl = currentImage;
    } else {
      // Otherwise treat currentImage as an ID and generate URL
      imageUrl = getDirectusAssetUrl(currentImage, { width: 200, quality: 90 }, { autoFormat: true, responsive: true });
    }
  }

  const hasImage = !!imageUrl;

  return (
    <Card className="bg-background border-strandly-brown/30 shadow-warm">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-6">
          {/* Profile Photo */}
          <div className="flex-shrink-0">
            <div className="relative">
              <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-strandly-brown/10 border-4 border-strandly-brown/20 flex items-center justify-center overflow-hidden">
                {imageUrl ? (
                  <OptimizedImage
                    src={imageUrl}
                    alt="Profile"
                    width={128}
                    height={128}
                    className="w-full h-full rounded-full"
                    aspectRatio={1}
                    objectFit="cover"
                    quality={90}
                    loading="eager"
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
                    logger.debug('🔄 Change Photo button clicked');
                    logger.debug('📁 File input ref:', fileInputRef.current);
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

                {hasImage && (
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
