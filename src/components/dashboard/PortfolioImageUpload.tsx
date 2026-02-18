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
import { ImageUploadService } from '@/lib/image-upload-service';
import { useImageValidation } from '@/hooks/useImageValidation';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { getDirectusAssetUrl } from '@/lib/directus-blog';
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

  // Image validation
  const portfolioValidation = useImageValidation({
    maxSize: 5 * 1024 * 1024, // 5MB
    maxWidth: 3000,
    maxHeight: 3000
  });

  // Debug logging
  logger.debug('🖼️ PortfolioImageUpload: currentImages received:', {
    length: currentImages?.length || 0,
    images: currentImages,
    isArray: Array.isArray(currentImages),
    firstImage: currentImages?.[0],
    allImageIds: currentImages?.map(img => img.id)
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);

    // Validate all files
    const isValid = await portfolioValidation.validateFiles(fileArray);
    if (!isValid) {
      portfolioValidation.errors.forEach(err => showError(err.message));
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    if (fileArray.length > 0) {
      uploadImages(fileArray);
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
        // Upload files using optimized ImageUploadService
        logger.debug('📤 Uploading files with optimization...', { count: files.length });
        
        const uploadResults = await ImageUploadService.uploadImages(files, { type: 'portfolio' });
        
        logger.debug('✅ Files uploaded successfully:', uploadResults.length);
        
        // Convert upload results to PortfolioImage format
        uploadResults.forEach(result => {
          const newImage: PortfolioImage = {
            id: result.id,
            directus_files_id: result.id,
            url: result.url
          };
          newImages.push(newImage);
        });

        if (newImages.length > 0) {
          // Update the stylist profile with new portfolio images
          await updateStylistPortfolio([...(currentImages || []), ...newImages]);
          
          // Wait a bit for Directus to process the relationship updates
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Refresh portfolio data from the server to ensure persistence
          // Retry up to 3 times in case of timing issues
          let refreshedImages = null;
          let refreshError = null;
          for (let attempt = 0; attempt < 3; attempt++) {
            const result = await robustDirectusApi.getStylistPortfolio(user?.id || '');
            if (result.error) {
              refreshError = result.error;
              logger.warn(`⚠️ Failed to refresh portfolio data (attempt ${attempt + 1}):`, refreshError);
              if (attempt < 2) {
                // Wait before retry
                await new Promise(resolve => setTimeout(resolve, 1000));
              }
            } else {
              refreshedImages = result.images;
              logger.debug('✅ Portfolio data refreshed from server:', refreshedImages.length);
              break;
            }
          }
          
          if (refreshError || !refreshedImages) {
            logger.warn('⚠️ Failed to refresh portfolio data after retries, using local state');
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
      // Error handling is now managed by useUpdateStatus, but add user-friendly message for storage errors
      const rawMessage = error instanceof Error ? error.message : 'Unknown error';
      if (rawMessage.includes('storage service') || rawMessage.includes('Service "files"') || rawMessage.includes("Couldn't save file")) {
        showError('Image storage is temporarily unavailable. Please try again in a few minutes.');
      }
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
      
      await updateStylistPortfolio(updatedImages);
      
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
            {(currentImages || []).map((image, index) => {
              const imageUrl = image.url || getDirectusAssetUrl(image.directus_files_id, { width: 400, quality: 80 }, { autoFormat: true });
              
              return (
                <div key={image.id || index} className="relative group">
                  <div className="aspect-square rounded-lg overflow-hidden bg-muted">
                    <OptimizedImage
                      src={imageUrl || image.directus_files_id}
                      alt={`Portfolio ${index + 1}`}
                      className="w-full h-full"
                      aspectRatio="square"
                      objectFit="cover"
                      loading="lazy"
                      width={400}
                      quality={80}
                      fallbackSrc="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik00MCA0MEg2MFY2MEg0MFY0MFoiIGZpbGw9IiM5Q0EzQUYiLz4KPC9zdmc+"
                    />
                  </div>
                  <Button
                    onClick={() => handleRemoveImage(image)}
                    disabled={isUpdating}
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2 bg-background/80 hover:bg-destructive hover:text-destructive-foreground transition-colors w-8 h-8 p-0 border border-border/50 shadow-sm rounded-full flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              );
            })}

            {/* Add Image Button (Visible when images exist) */}
            {(currentImages || []).length > 0 && (
              <button
                onClick={handleUploadClick}
                disabled={isUploading || isUpdating}
                className="aspect-square rounded-lg border-2 border-dashed border-strandly-brown/40 hover:border-strandly-brown/60 hover:bg-strandly-brown/5 transition-all flex flex-col items-center justify-center p-4 group disabled:opacity-50 disabled:cursor-not-allowed"
                type="button"
                id="add-portfolio-image-btn"
              >
                {isUploading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="w-6 h-6 animate-spin text-strandly-brown/60 mb-2" />
                    <span className="text-[10px] text-strandly-brown/40 font-medium">Uploading...</span>
                  </div>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-full bg-strandly-brown/10 flex items-center justify-center mb-2 group-hover:bg-strandly-brown/20 transition-colors">
                      <Upload className="w-5 h-5 text-strandly-brown/60 group-hover:text-strandly-brown/80" />
                    </div>
                    <span className="text-xs font-medium text-strandly-brown/60 group-hover:text-strandly-brown/80 text-center">
                      Add Image
                    </span>
                  </>
                )}
              </button>
            )}

            {/* Initial Upload Placeholder (Visible when NO images exist) */}
            {(currentImages || []).length === 0 && (
              <div className="col-span-2 sm:col-span-3 lg:col-span-4 text-center py-12 bg-strandly-brown/5 rounded-xl border border-strandly-brown/10" id="portfolio-upload-placeholder">
                <ImageIcon className="w-12 h-12 text-strandly-brown/40 mx-auto mb-4" />
                <p className="text-strandly-brown/60 mb-6 font-medium">No portfolio images yet</p>
                <Button
                  onClick={handleUploadClick}
                  disabled={isUploading || isUpdating}
                  variant="hero"
                  size="default"
                  className="flex items-center space-x-2 shadow-md"
                >
                  {isUploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Upload className="w-4 h-4" />
                  )}
                  <span>Upload Your First Images</span>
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
