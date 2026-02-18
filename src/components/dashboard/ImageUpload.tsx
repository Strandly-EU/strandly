import { logger } from '@/utils/logger';

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, Loader2, Trash2 } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { useUpdateStatus } from '@/hooks/useUpdateStatus';
import { UpdateStatusIndicator } from './UpdateStatusIndicator';

interface ImageUploadProps {
  currentImage?: string | null;
  onImageUpdate: (imageUrl: string | null) => void;
  isUpdating?: boolean;
  title: string;
  description: string;
  placeholder: string;
  icon: React.ReactNode;
  imageType: 'profile' | 'cover';
  className?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({
  currentImage,
  onImageUpdate,
  isUpdating = false,
  title,
  description,
  placeholder,
  icon,
  imageType,
  className = ""
}) => {
  const { user } = useUser();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showSuccess, showError } = useToastSimple();
  const updateStatus = useUpdateStatus({
    onSuccess: () => {
      showSuccess(`${title} updated successfully!`);
    },
    onError: (error) => {
      showError(`Failed to update ${title.toLowerCase()}`, error.message);
    }
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showError('Please select a valid image file');
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      showError('Image size must be less than 5MB');
      return;
    }

    setIsUploading(true);

    try {
      logger.debug(`📤 Uploading ${imageType} image...`, { fileName: file.name });
      
      await updateStatus.executeUpdate(async () => {
        // Upload the image
        const result = await robustDirectusApi.uploadImage(file, imageType === 'cover' ? 'profile' : imageType);
        
        if (result.error || !result.image?.id) {
          throw new Error(result.error || 'Failed to upload image');
        }

        logger.debug(`✅ ${imageType} image uploaded successfully:`, result.image.id);

        // Update the stylist profile with the new image
        const { success, error: updateError } = await robustDirectusApi.updateStylistCoverImage(
          user?.id || '',
          result.image.id
        );

        if (!success || updateError) {
          throw new Error(updateError || 'Failed to update profile');
        }

        logger.debug(`✅ ${imageType} image updated successfully`);

        // Construct the image URL
        const imageUrl = `${import.meta.env.VITE_DIRECTUS_URL}/assets/${result.image.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`;
        
        // Update the parent component
        onImageUpdate(imageUrl);
        
        return imageUrl;
      }, `${title} uploaded successfully!`);

    } catch (error) {
      logger.error(`❌ Failed to upload ${imageType} image:`, error);
      // Error handling is now managed by useUpdateStatus, but improve the message
      const rawMessage = error instanceof Error ? error.message : 'Unknown error';
      if (rawMessage.includes('storage service') || rawMessage.includes('Service "files"') || rawMessage.includes("Couldn't save file")) {
        showError('Image storage is temporarily unavailable. Please try again in a few minutes.');
      }
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = async () => {
    try {
      logger.debug(`🗑️ Removing ${imageType} image...`);
      
      // Update the stylist profile to remove the image
      const { success, error: updateError } = await robustDirectusApi.updateStylistCoverImage(
        user?.id || '',
        ''
      );

      if (!success || updateError) {
        throw new Error(updateError || 'Failed to remove image');
      }

      logger.debug(`✅ ${imageType} image removed successfully`);

      // Update the parent component
      onImageUpdate(null);
      
      showSuccess(`${title} removed successfully!`);
    } catch (error) {
      logger.error(`❌ Failed to remove ${imageType} image:`, error);
      showError(`Failed to remove ${title.toLowerCase()}. Please try again.`);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className={`bg-background border-2 border-dashed border-strandly-brown/60 shadow-warm ${className}`}>
      <CardHeader>
        <CardTitle className="text-xl font-display text-foreground flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {icon}
            <span>{title}</span>
          </div>
          <UpdateStatusIndicator 
            status={updateStatus.status} 
            message={updateStatus.error?.message}
            size="sm"
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Description */}
          <p className="text-sm text-muted-foreground">
            {description}
          </p>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Image Display or Upload Area */}
          {currentImage ? (
            <div className="relative group">
              <div className="flex justify-center">
                <img
                  src={currentImage}
                  alt={title}
                  className="max-w-full h-64 object-cover rounded-lg border border-strandly-brown/20 hover:shadow-lg transition-shadow"
                  onLoad={() => {
                    logger.debug(`✅ ${imageType} image loaded successfully:`, currentImage);
                  }}
                  onError={(e) => {
                    logger.error(`❌ Failed to load ${imageType} image:`, {
                      currentImage,
                      imageType
                    });
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              
              {/* Remove Button */}
              <Button
                onClick={handleRemoveImage}
                disabled={isUpdating || isUploading}
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-strandly-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                {icon}
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">{placeholder}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Add a professional {title.toLowerCase()} to make your profile stand out
              </p>
              
              {/* Upload Button */}
              <Button
                onClick={handleUploadClick}
                disabled={isUploading || isUpdating}
                variant="hero-outline"
                className="flex items-center space-x-2"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{isUploading ? 'Uploading...' : `Upload ${title}`}</span>
              </Button>
            </div>
          )}

          {/* Upload Guidelines */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>• Supported formats: JPG, PNG, GIF</p>
            <p>• Maximum file size: 5MB</p>
            <p>• Recommended size: 800x800px or larger</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
