import { logger } from '@/utils/logger';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Upload, CheckCircle, AlertCircle, X } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { SimpleSignupService } from '@/lib/simple-signup-service';
import { ImageUploadService } from '@/lib/image-upload-service';
import { useImageValidation } from '@/hooks/useImageValidation';
import { OptimizedImage } from '@/components/ui/OptimizedImage';
import { useToastSimple } from '@/hooks/use-toast-simple';

interface ImagePreview {
  file: File;
  previewUrl: string;
  optimizedSize?: number;
  originalSize: number;
  dimensions?: { width: number; height: number };
  isOptimizing?: boolean;
}

const ImagesPage = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { showError, showSuccess } = useToastSimple();
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [coverImagePreview, setCoverImagePreview] = useState<ImagePreview | null>(null);
  const [portfolioPreviews, setPortfolioPreviews] = useState<ImagePreview[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationProgress, setOptimizationProgress] = useState<string>('');

  // Image validation hooks
  const profileValidation = useImageValidation({
    maxSize: 5 * 1024 * 1024, // 5MB
    maxWidth: 2000,
    maxHeight: 2000
  });

  const portfolioValidation = useImageValidation({
    maxSize: 5 * 1024 * 1024, // 5MB
    maxWidth: 3000,
    maxHeight: 3000
  });

  // Refs for file inputs
  const coverImageRef = useRef<HTMLInputElement>(null);
  const portfolioRef = useRef<HTMLInputElement>(null);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (coverImagePreview?.previewUrl) {
        URL.revokeObjectURL(coverImagePreview.previewUrl);
      }
      portfolioPreviews.forEach(preview => {
        if (preview.previewUrl) {
          URL.revokeObjectURL(preview.previewUrl);
        }
      });
    };
  }, [coverImagePreview, portfolioPreviews]);

  // Click handlers for file inputs
  const handleCoverImageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    logger.debug('🖱️ Cover image input clicked');
    logger.debug('🔍 Cover image ref:', coverImageRef.current);
    logger.debug('🔍 Is uploading:', isUploading);
    
    if (isUploading) {
      logger.debug('⚠️ Upload in progress, ignoring click');
      return;
    }
    
    // Use setTimeout to ensure the click happens after the current event loop
    setTimeout(() => {
      const input = document.getElementById('cover_image') as HTMLInputElement;
      if (input) {
        logger.debug('✅ Found input by ID, clicking...');
        // Create a new click event to ensure it's triggered properly
        const clickEvent = new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        input.dispatchEvent(clickEvent);
      } else if (coverImageRef.current) {
        logger.debug('✅ Found input by ref, clicking...');
        coverImageRef.current.click();
      } else {
        logger.error('❌ Could not find cover image input');
      }
    }, 0);
  };

  const handlePortfolioClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    logger.debug('🖱️ Portfolio input clicked');
    logger.debug('🔍 Portfolio ref:', portfolioRef.current);
    logger.debug('🔍 Is uploading:', isUploading);
    
    if (isUploading) {
      logger.debug('⚠️ Upload in progress, ignoring click');
      return;
    }
    
    // Use setTimeout to ensure the click happens after the current event loop
    setTimeout(() => {
      const input = document.getElementById('portfolio') as HTMLInputElement;
      if (input) {
        logger.debug('✅ Found portfolio input by ID, clicking...');
        // Create a new click event to ensure it's triggered properly
        const clickEvent = new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        input.dispatchEvent(clickEvent);
      } else if (portfolioRef.current) {
        logger.debug('✅ Found portfolio input by ref, clicking...');
        portfolioRef.current.click();
      } else {
        logger.error('❌ Could not find portfolio input');
      }
    }, 0);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    logger.debug('🔄 File input changed:', e.target.name, e.target.files);
    
    if (!e.target.files || e.target.files.length === 0) {
      logger.debug('❌ No files selected');
      return;
    }

    if (e.target.name === 'cover_image') {
      const file = e.target.files[0];
      logger.debug('📁 Cover image selected:', file);

      // Validate file
      const isValid = await profileValidation.validateFile(file);
      if (!isValid) {
        profileValidation.errors.forEach(err => showError(err.message));
        e.target.value = ''; // Reset input
        return;
      }

      setIsOptimizing(true);
      setOptimizationProgress('Optimizing image...');

      try {
        // Optimize and create preview
        const previewUrl = URL.createObjectURL(file);
        setCoverImage(file);
        setCoverImagePreview({
          file,
          previewUrl,
          originalSize: file.size,
          isOptimizing: true
        });

        // Note: Actual optimization happens during upload
        // We show the original file for preview, optimization happens on submit
        setOptimizationProgress('');
        setIsOptimizing(false);
      } catch (error) {
        logger.error('❌ Failed to process cover image:', error);
        showError('Failed to process image. Please try another file.');
        setIsOptimizing(false);
        setOptimizationProgress('');
        e.target.value = '';
      }
    } else {
      const files = Array.from(e.target.files);
      logger.debug('📁 Portfolio images selected:', files);

      setIsOptimizing(true);
      setOptimizationProgress(`Validating ${files.length} image(s)...`);

      try {
        // Validate all files
        const isValid = await portfolioValidation.validateFiles(files);
        if (!isValid) {
          portfolioValidation.errors.forEach(err => showError(err.message));
          e.target.value = '';
          setIsOptimizing(false);
          setOptimizationProgress('');
          return;
        }

        // Create previews
        const previews: ImagePreview[] = files.map(file => ({
          file,
          previewUrl: URL.createObjectURL(file),
          originalSize: file.size,
          isOptimizing: false
        }));

        setPortfolio(files);
        setPortfolioPreviews(previews);
        setOptimizationProgress('');
        setIsOptimizing(false);
      } catch (error) {
        logger.error('❌ Failed to process portfolio images:', error);
        showError('Failed to process images. Please try again.');
        setIsOptimizing(false);
        setOptimizationProgress('');
        e.target.value = '';
      }
    }
  };

  const removeCoverImage = () => {
    if (coverImagePreview?.previewUrl) {
      URL.revokeObjectURL(coverImagePreview.previewUrl);
    }
    setCoverImage(null);
    setCoverImagePreview(null);
    if (coverImageRef.current) {
      coverImageRef.current.value = '';
    }
  };

  const removePortfolioImage = (index: number) => {
    const preview = portfolioPreviews[index];
    if (preview?.previewUrl) {
      URL.revokeObjectURL(preview.previewUrl);
    }

    const newPortfolio = portfolio.filter((_, i) => i !== index);
    const newPreviews = portfolioPreviews.filter((_, i) => i !== index);
    
    setPortfolio(newPortfolio);
    setPortfolioPreviews(newPreviews);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    logger.debug('🔍 ImagesPage: Continue button clicked');
    setIsUploading(true);
    setSyncError(null);

    try {
      const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      logger.debug('📦 Current onboarding data before saving images:', stylistOnboardingData);
      
      let coverImageId: string | null = null;
      let portfolioIds: string[] = [];

      // Upload cover image if selected (with optimization)
      if (coverImage) {
        logger.debug('🔄 Uploading cover image with optimization...');
        setOptimizationProgress('Optimizing and uploading profile image...');
        try {
          const result = await ImageUploadService.uploadImage(coverImage, { type: 'profile' });
          
          if (!result?.id) {
            throw new Error('Upload succeeded but no image ID was returned');
          }
          
          coverImageId = result.id;
          logger.debug('✅ Cover image uploaded:', coverImageId);
          showSuccess('Profile image uploaded successfully!');
        } catch (error: any) {
          logger.error('❌ Failed to upload cover image:', error);
          const errorMessage = error?.message || 'Failed to upload profile image';
          showError(`Failed to upload profile image: ${errorMessage}. You can add it later.`);
          // Don't set coverImageId, let it remain null so user knows it failed
          // Continue with onboarding but without the image
        }
      }

      // Upload portfolio images if selected (with optimization)
      if (portfolio.length > 0) {
        logger.debug('🔄 Uploading portfolio images with optimization...');
        setOptimizationProgress(`Optimizing and uploading ${portfolio.length} portfolio image(s)...`);
        try {
          const results = await ImageUploadService.uploadImages(portfolio, { type: 'portfolio' });
          
          if (!results || results.length === 0) {
            throw new Error('No images were uploaded successfully');
          }
          
          portfolioIds = results.map(r => {
            if (!r?.id) {
              logger.warn('⚠️ Upload result missing ID:', r);
              return null;
            }
            return r.id;
          }).filter((id): id is string => id !== null);
          
          if (portfolioIds.length === 0) {
            throw new Error('All portfolio image uploads failed');
          }
          
          logger.debug('✅ Portfolio images uploaded:', portfolioIds);
          
          if (portfolioIds.length < portfolio.length) {
            showError(`Only ${portfolioIds.length} of ${portfolio.length} portfolio image(s) uploaded successfully. You can add more later.`);
          } else {
            showSuccess(`${portfolioIds.length} portfolio image(s) uploaded successfully!`);
          }
        } catch (error: any) {
          logger.error('❌ Failed to upload portfolio images:', error);
          const errorMessage = error?.message || 'Failed to upload portfolio images';
          showError(`Failed to upload portfolio images: ${errorMessage}. You can add them later.`);
          // Don't set portfolioIds, let it remain empty so user knows it failed
          // Continue with onboarding but without the images
        }
      }
      
      setOptimizationProgress('');
      
      // Store image IDs in localStorage
      const updatedData = {
        ...stylistOnboardingData,
        cover_image_id: coverImageId,
        portfolio_ids: portfolioIds,
        cover_image_name: coverImage?.name || null,
        portfolio_names: portfolio.map(f => f.name),
        imagesReady: true
      };
      
      logger.debug('💾 Saving updated data to localStorage:', updatedData);
      localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedData));
      
      // Set user type in localStorage as backup
      localStorage.setItem('user_type', 'stylist');
      
      // Check if user is already signed in with Clerk
      if (user) {
        // If user is already signed in, set user type in metadata FIRST
        try {
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'stylist'
            }
          });
          logger.debug('✅ User type set to stylist in Clerk metadata');
        } catch (error) {
          logger.warn('⚠️ Failed to set user type in Clerk metadata:', error);
        }
        logger.debug('✅ User already signed in, completing stylist profile creation...');
        
        // Create stylist profile directly since user is already signed in
        try {
          const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
          
          logger.debug('📦 Complete onboarding data being passed to createStylistUser:', stylistOnboardingData);
          
          // Use SimpleSignupService to create the stylist profile with ALL data
          // Pass image IDs instead of File objects to avoid duplicate uploads
          const result = await SimpleSignupService.createStylistUser(user, {
            first_name: stylistOnboardingData.first_name || user.firstName || '',
            last_name: stylistOnboardingData.last_name || user.lastName || '',
            phone_number: stylistOnboardingData.phone_number || '',
            bio: stylistOnboardingData.bio || '',
            headline: stylistOnboardingData.headline || '',
            location: stylistOnboardingData.location || '',
            location_details: stylistOnboardingData.location_details || null,
            specialties: stylistOnboardingData.specialties || [],
            // Pass pre-uploaded image IDs instead of File objects
            cover_image_id: coverImageId,
            portfolio_ids: portfolioIds,
            user_type: 'stylist' as const,
            experience: stylistOnboardingData.experience || '',
            // Add all the missing fields
            social_instagram: stylistOnboardingData.social_instagram || '',
            social_website: stylistOnboardingData.social_website || '',
            social_tiktok: stylistOnboardingData.social_tiktok || '',
            social_links: stylistOnboardingData.social_links || {},
            services: stylistOnboardingData.services || [],
            account_type: stylistOnboardingData.account_type || 'individual',
            business_name: stylistOnboardingData.business_name || '',
            business_license: stylistOnboardingData.business_license || ''
          });
          
          if (result.success) {
            logger.debug('✅ Stylist profile created successfully, navigating to dashboard...');
            navigate('/stylist/dashboard');
          } else {
            logger.error('❌ Failed to create stylist profile:', result.error);
            setSyncError(result.error || 'Failed to create stylist profile');
          }
        } catch (error: any) {
          logger.error('❌ Error creating stylist profile:', error);
          setSyncError(error.message || 'Failed to create stylist profile');
        }
      } else {
        logger.debug('🧭 User not signed in, navigating to Clerk signup...');
        // Navigate to Clerk signup - onboarding data is ready
        navigate('/onboarding/stylist/signup');
      }
      
    } catch (error: any) {
      logger.error('❌ Failed to save images:', error);
      setSyncError(error.message);
      showError('Failed to upload images. Please try again.');
    } finally {
      setIsUploading(false);
      setOptimizationProgress('');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-body text-foreground">
      <div className="w-full max-w-4xl mx-auto">
        <h1 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-center mb-6 sm:mb-8 text-foreground">Upload Your Images</h1>
        <div className="p-4 sm:p-6 lg:p-8 border border-strandly-brown/30 rounded-lg bg-background shadow-warm">
          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl mb-4 sm:mb-6 text-center text-foreground">Showcase Your Work</h2>
          <p className="text-center text-sm sm:text-base text-foreground/70 mb-6 sm:mb-8">
            Images are optional - you can add them later in your profile
          </p>
          
          {syncError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <p className="text-red-600 font-body text-sm">{syncError}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            {/* Cover Image Section */}
            <div className="space-y-4">
              <label htmlFor="cover_image" className="flex text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3 items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                Profile Image
                {isUploading && <Loader2 className="h-4 w-4 animate-spin text-strandly-brown" />}
                {coverImage && !isUploading && <CheckCircle className="h-4 w-4 text-green-600" />}
              </label>
              
              <input 
                ref={coverImageRef}
                id="cover_image" 
                type="file" 
                name="cover_image" 
                accept="image/*"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              
              <button
                type="button"
                onClick={handleCoverImageClick}
                disabled={isUploading}
                className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md hover:bg-strandly-brown/10 focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed text-sm sm:text-base text-left flex items-center justify-between"
              >
                <span className="text-gray-500">
                  {coverImage ? coverImage.name : 'Choose file'}
                </span>
                <Upload className="w-4 h-4 text-strandly-brown" />
              </button>
              
              <p className="text-xs sm:text-sm text-foreground/70">This will be your main profile image</p>
              
              {/* Optimization Progress */}
              {isOptimizing && optimizationProgress && (
                <div className="text-xs text-strandly-brown/70 flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>{optimizationProgress}</span>
                </div>
              )}
              
              {/* Cover Image Preview */}
              {coverImagePreview && (
                <div className="relative inline-block">
                  <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-lg overflow-hidden border border-strandly-brown/30">
                    <OptimizedImage
                      src={coverImagePreview.previewUrl}
                      alt="Profile preview"
                      width={160}
                      height={160}
                      className="w-full h-full"
                      aspectRatio="square"
                      objectFit="cover"
                      loading="eager"
                    />
                    {coverImagePreview.isOptimizing && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Loader2 className="h-6 w-6 animate-spin text-white" />
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={removeCoverImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors z-10"
                    disabled={isUploading}
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {coverImagePreview.originalSize && (
                    <div className="mt-2 text-xs text-foreground/60">
                      Size: {(coverImagePreview.originalSize / 1024).toFixed(1)} KB
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Portfolio Images Section */}
            <div className="space-y-4">
              <label htmlFor="portfolio" className="flex text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3 items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                Portfolio Images
                {isUploading && <Loader2 className="h-4 w-4 animate-spin text-strandly-brown" />}
                {portfolio.length > 0 && !isUploading && <CheckCircle className="h-4 w-4 text-green-600" />}
              </label>
              
              <input 
                ref={portfolioRef}
                id="portfolio" 
                type="file" 
                name="portfolio" 
                accept="image/*"
                multiple 
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              
              <button
                type="button"
                onClick={handlePortfolioClick}
                disabled={isUploading}
                className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md hover:bg-strandly-brown/10 focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed text-sm sm:text-base text-left flex items-center justify-between"
              >
                <span className="text-gray-500">
                  {portfolio.length > 0 ? `${portfolio.length} file(s) selected` : 'Choose files'}
                </span>
                <Upload className="w-4 h-4 text-strandly-brown" />
              </button>
              
              <p className="text-xs sm:text-sm text-foreground/70">Upload multiple images to showcase your work</p>
              
              {/* Portfolio Images Preview */}
              {portfolioPreviews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {portfolioPreviews.map((preview, index) => (
                    <div key={index} className="relative group">
                      <div className="relative aspect-square rounded-lg overflow-hidden border border-strandly-brown/30 bg-muted">
                        <OptimizedImage
                          src={preview.previewUrl}
                          alt={`Portfolio preview ${index + 1}`}
                          className="w-full h-full"
                          aspectRatio="square"
                          objectFit="cover"
                          loading="lazy"
                          fallbackSrc="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik00MCA0MEg2MFY2MEg0MFY0MFoiIGZpbGw9IiM5Q0EzQUYiLz4KPC9zdmc+"
                        />
                        {preview.isOptimizing && (
                          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                            <Loader2 className="h-4 w-4 animate-spin text-white" />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removePortfolioImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100 z-10"
                        disabled={isUploading}
                      >
                        <X className="w-3 h-3" />
                      </button>
                      {preview.originalSize && (
                        <div className="mt-1 text-xs text-foreground/60 text-center">
                          {(preview.originalSize / 1024).toFixed(1)} KB
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Navigation Buttons */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 sm:gap-6 pt-6 sm:pt-8">
              <button 
                type="button" 
                onClick={() => navigate('/onboarding/stylist/bio')} 
                className="w-full sm:w-auto px-6 py-3 sm:py-4 bg-background border border-strandly-brown/30 text-strandly-brown rounded-lg hover:bg-strandly-brown/10 transition-colors font-medium text-sm sm:text-base"
              >
                Back
              </button>
              <button 
                type="submit" 
                disabled={isUploading}
                className="w-full sm:w-auto px-6 py-3 sm:py-4 bg-strandly-brown text-white rounded-lg hover:bg-strandly-brown/90 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base shadow-warm"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading Images...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload & Continue
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ImagesPage;
