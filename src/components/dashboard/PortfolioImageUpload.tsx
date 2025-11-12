import { logger } from '@/utils/logger';

import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Upload, 
  Loader2,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUser } from '@clerk/clerk-react';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { useUpdateStatus } from '@/hooks/useUpdateStatus';
import { UpdateStatusIndicator } from './UpdateStatusIndicator';

interface PortfolioImage {
  id: string;
  directus_files_id: string;
  url?: string;
}

interface PortfolioImageUploadProps {
  currentImages: PortfolioImage[];
  onImagesUpdate: (images: PortfolioImage[]) => void;
  isUpdating?: boolean;
}

export const PortfolioImageUpload: React.FC<PortfolioImageUploadProps> = ({
  currentImages,
  onImagesUpdate,
  isUpdating = false
}) => {
  logger.debug('🔍 DEBUG: PortfolioImageUpload received currentImages:', currentImages);
  const { user } = useUser();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showSuccess, showError } = useToastSimple();
  const updateStatus = useUpdateStatus({
    onSuccess: () => {
      showSuccess('Portfolio images updated successfully!');
    },
    onError: (error) => {
      showError('Failed to update portfolio images', error.message);
    }
  });

  // Debug logging
  logger.debug('🖼️ PortfolioImageUpload: currentImages received:', {
    length: currentImages?.length || 0,
    images: currentImages,
    isArray: Array.isArray(currentImages),
    firstImage: currentImages?.[0],
    allImageIds: currentImages?.map(img => img.id)
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // Validate files
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        showError(`Please select a valid image file for ${file.name}`);
        continue;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showError(`Image size must be less than 5MB for ${file.name}`);
        continue;
      }

      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      uploadImages(validFiles);
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadImages = async (files: File[]) => {
    setIsUploading(true);
    const newImages: PortfolioImage[] = [];

    try {
      logger.debug('🔄 Starting portfolio image upload...', {
        fileCount: files.length,
      });

      await updateStatus.executeUpdate(async () => {
        // Upload each file using robust API
        for (const file of files) {
          try {
            logger.debug('📤 Uploading file:', file.name);

            const result = await robustDirectusApi.uploadImage(file, 'portfolio');
            
            if (result.error) {
              logger.error('❌ Upload failed for', file.name, ':', result.error);
              throw new Error(`Failed to upload ${file.name}: ${result.error}`);
            } else {
              logger.debug('✅ File uploaded successfully:', result.image);
              
              const newImage: PortfolioImage = {
                id: result.image.id,
                directus_files_id: result.image.id,
                url: `${import.meta.env.VITE_DIRECTUS_URL}/assets/${result.image.id}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}`
              };
              
              newImages.push(newImage);
            }
          } catch (error) {
            logger.error('❌ Failed to upload file:', file.name, error);
            throw new Error(`Failed to upload ${file.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
        }

        if (newImages.length > 0) {
          // Update the stylist profile with new portfolio images
          await updateStylistPortfolio([...(currentImages || []), ...newImages]);
          
          // Refresh portfolio data from the server to ensure persistence
          const { images: refreshedImages, error: refreshError } = await robustDirectusApi.getStylistPortfolio(user?.id || '');
          
          if (refreshError) {
            logger.warn('⚠️ Failed to refresh portfolio data:', refreshError);
            // Fallback to local state update
            onImagesUpdate([...(currentImages || []), ...newImages]);
          } else {
            logger.debug('✅ Portfolio data refreshed from server:', refreshedImages.length);
            onImagesUpdate(refreshedImages);
          }
        }

        return newImages;
      }, `${newImages.length} portfolio image(s) uploaded successfully!`);

    } catch (error) {
      logger.error('❌ Failed to upload portfolio images:', error);
      // Error handling is now managed by useUpdateStatus
    } finally {
      setIsUploading(false);
    }
  };

  const updateStylistPortfolio = async (images: PortfolioImage[]) => {
    try {
      logger.debug('🔄 Updating stylist portfolio...', {
        imageCount: images.length,
        userId: user?.id,
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Use robust API to update portfolio
      const imageIds = images.map(img => img.directus_files_id || img.id);
      const result = await robustDirectusApi.updateStylistPortfolio(user.id, imageIds);
      
      if (result.error) {
        throw new Error(result.error);
      }

      logger.debug('✅ Stylist portfolio updated successfully');

    } catch (error) {
      logger.error('❌ Failed to update stylist portfolio:', error);
      throw error;
    }
  };

  const handleRemoveImage = async (imageToRemove: PortfolioImage) => {
    try {
      logger.debug('🗑️ Removing portfolio image:', imageToRemove);
      
      const updatedImages = (currentImages || []).filter(img => img.id !== imageToRemove.id);
      logger.debug('🗑️ Updated images after removal:', updatedImages.length);
      
      // Extract file IDs for the API call
      const imageIds = updatedImages.map(img => img.directus_files_id || img.id);
      logger.debug('🗑️ Image IDs to keep:', imageIds);
      
      await updateStylistPortfolio(imageIds as unknown as PortfolioImage[]);
      
      // Refresh portfolio data from the server to ensure persistence
      const { images: refreshedImages, error: refreshError } = await robustDirectusApi.getStylistPortfolio(user?.id || '');
      
      if (refreshError) {
        logger.warn('⚠️ Failed to refresh portfolio data after removal:', refreshError);
        // Fallback to local state update
        onImagesUpdate(updatedImages);
      } else {
        logger.debug('✅ Portfolio data refreshed from server after removal:', refreshedImages.length);
        onImagesUpdate(refreshedImages);
      }
      
      showSuccess('Portfolio image removed successfully!');
    } catch (error) {
      logger.error('❌ Failed to remove image:', error);
      showError('Failed to remove portfolio image. Please try again.');
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <Card className="bg-background border-2 border-dashed border-strandly-brown/60 shadow-warm">
      <CardHeader>
        <CardTitle className="text-xl font-display text-foreground flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <ImageIcon className="w-5 h-5" />
            <span>Portfolio Images</span>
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
          {/* Upload Description */}
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">
              Upload images to showcase your work. Maximum 5MB per image.
            </p>
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Images Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(currentImages || []).map((image, index) => (
              <div key={image.id || index} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                  <img
                    src={image.url || `https://strandly.onrender.com/assets/${image.directus_files_id}`}
                    alt={`Portfolio ${index + 1}`}
                    className="w-full h-full object-cover"
                    onLoad={() => {
                      logger.debug('✅ Image loaded successfully:', image.id, image.url);
                    }}
                    onError={(e) => {
                      logger.error('❌ Failed to load image:', {
                        image,
                        url: image.url,
                        directus_files_id: image.directus_files_id,
                        constructedUrl: `https://strandly.onrender.com/assets/${image.directus_files_id}`
                      });
                      // Show a placeholder instead of hiding
                      e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik00MCA0MEg2MFY2MEg0MFY0MFoiIGZpbGw9IiM5Q0EzQUYiLz4KPC9zdmc+';
                    }}
                  />
                </div>
                <Button
                  onClick={() => handleRemoveImage(image)}
                  disabled={isUpdating}
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}

            {/* Upload Placeholder */}
            {(currentImages || []).length === 0 && (
              <div className="col-span-2 sm:col-span-3 lg:col-span-4 text-center py-12">
                <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No portfolio images yet</p>
                <Button
                  onClick={handleUploadClick}
                  disabled={isUploading || isUpdating}
                  variant="hero-outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>Upload Images</span>
                </Button>
              </div>
            )}
          </div>

          {/* Upload Guidelines */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>• Supported formats: JPG, PNG, GIF</p>
            <p>• Maximum file size: 5MB per image</p>
            <p>• Recommended size: 800x800px or larger</p>
            <p>• You can upload multiple images at once</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
