
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Upload, CheckCircle, AlertCircle, X } from 'lucide-react';
import { useUser } from '@clerk/clerk-react';
import { robustDirectusApi } from '@/lib/robust-directus-api';
import { SimpleSignupService } from '@/lib/simple-signup-service';

const ImagesPage = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<{
    coverImage: string | null;
    portfolio: string[];
  }>({
    coverImage: null,
    portfolio: []
  });

  // Refs for file inputs
  const coverImageRef = useRef<HTMLInputElement>(null);
  const portfolioRef = useRef<HTMLInputElement>(null);

  // Click handlers for file inputs
  const handleCoverImageClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('🖱️ Cover image input clicked');
    console.log('🔍 Cover image ref:', coverImageRef.current);
    console.log('🔍 Is uploading:', isUploading);
    
    if (isUploading) {
      console.log('⚠️ Upload in progress, ignoring click');
      return;
    }
    
    // Use setTimeout to ensure the click happens after the current event loop
    setTimeout(() => {
      const input = document.getElementById('cover_image') as HTMLInputElement;
      if (input) {
        console.log('✅ Found input by ID, clicking...');
        // Create a new click event to ensure it's triggered properly
        const clickEvent = new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        input.dispatchEvent(clickEvent);
      } else if (coverImageRef.current) {
        console.log('✅ Found input by ref, clicking...');
        coverImageRef.current.click();
      } else {
        console.error('❌ Could not find cover image input');
      }
    }, 0);
  };

  const handlePortfolioClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log('🖱️ Portfolio input clicked');
    console.log('🔍 Portfolio ref:', portfolioRef.current);
    console.log('🔍 Is uploading:', isUploading);
    
    if (isUploading) {
      console.log('⚠️ Upload in progress, ignoring click');
      return;
    }
    
    // Use setTimeout to ensure the click happens after the current event loop
    setTimeout(() => {
      const input = document.getElementById('portfolio') as HTMLInputElement;
      if (input) {
        console.log('✅ Found portfolio input by ID, clicking...');
        // Create a new click event to ensure it's triggered properly
        const clickEvent = new MouseEvent('click', {
          view: window,
          bubbles: true,
          cancelable: true
        });
        input.dispatchEvent(clickEvent);
      } else if (portfolioRef.current) {
        console.log('✅ Found portfolio input by ref, clicking...');
        portfolioRef.current.click();
      } else {
        console.error('❌ Could not find portfolio input');
      }
    }, 0);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('🔄 File input changed:', e.target.name, e.target.files);
    
    if (e.target.files) {
      if (e.target.name === 'cover_image') {
        const file = e.target.files[0];
        console.log('📁 Cover image selected:', file);
        setCoverImage(file);
        // Create preview URL
        const url = URL.createObjectURL(file);
        setPreviewUrls(prev => ({ ...prev, coverImage: url }));
      } else {
        const files = Array.from(e.target.files);
        console.log('📁 Portfolio images selected:', files);
        setPortfolio(files);
        // Create preview URLs
        const urls = files.map(file => URL.createObjectURL(file));
        setPreviewUrls(prev => ({ ...prev, portfolio: urls }));
      }
    } else {
      console.log('❌ No files selected');
    }
  };

  const removeCoverImage = () => {
    setCoverImage(null);
    if (previewUrls.coverImage) {
      URL.revokeObjectURL(previewUrls.coverImage);
    }
    setPreviewUrls(prev => ({ ...prev, coverImage: null }));
  };

  const removePortfolioImage = (index: number) => {
    const newPortfolio = portfolio.filter((_, i) => i !== index);
    setPortfolio(newPortfolio);
    
    // Revoke URL and update preview
    if (previewUrls.portfolio[index]) {
      URL.revokeObjectURL(previewUrls.portfolio[index]);
    }
    const newUrls = previewUrls.portfolio.filter((_, i) => i !== index);
    setPreviewUrls(prev => ({ ...prev, portfolio: newUrls }));
  };

  const uploadImageToDirectus = async (file: File, type: 'cover' | 'portfolio'): Promise<string> => {
    console.log(`📤 Uploading ${type} image:`, file.name);
    
    const { image, error } = await robustDirectusApi.uploadImage(file, type === 'cover' ? 'profile' : type);
    
    if (error || !image) {
      throw new Error(error || 'Failed to upload image');
    }
    
    console.log(`✅ ${type} image uploaded successfully:`, image.id);
    return image.id;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🔍 ImagesPage: Continue button clicked');
    setIsUploading(true);
    setSyncError(null);

    try {
      const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      console.log('📦 Current onboarding data before saving images:', stylistOnboardingData);
      
      let coverImageId: string | null = null;
      let portfolioIds: string[] = [];

      // Upload cover image if selected
      if (coverImage) {
        console.log('🔄 Uploading cover image to Directus...');
        try {
          coverImageId = await uploadImageToDirectus(coverImage, 'cover');
          console.log('✅ Cover image uploaded:', coverImageId);
        } catch (error) {
          console.warn('⚠️ Failed to upload cover image, continuing without it:', error);
        }
      }

      // Upload portfolio images if selected
      if (portfolio.length > 0) {
        console.log('🔄 Uploading portfolio images to Directus...');
        try {
          portfolioIds = await Promise.all(portfolio.map(file => uploadImageToDirectus(file, 'portfolio')));
          console.log('✅ Portfolio images uploaded:', portfolioIds);
        } catch (error) {
          console.warn('⚠️ Failed to upload portfolio images, continuing without them:', error);
        }
      }
      
      // Store image IDs in localStorage
      const updatedData = {
        ...stylistOnboardingData,
        cover_image_id: coverImageId,
        portfolio_ids: portfolioIds,
        cover_image_name: coverImage?.name || null,
        portfolio_names: portfolio.map(f => f.name),
        imagesReady: true
      };
      
      console.log('💾 Saving updated data to localStorage:', updatedData);
      localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedData));
      
      // Set user type in localStorage as backup
      localStorage.setItem('user_type', 'stylist');
      
      // Check if user is already signed in with Clerk
      if (user) {
        // If user is already signed in, set user type and onboarding data in metadata FIRST
        try {
          const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
          
          await user.update({
            unsafeMetadata: {
              ...user.unsafeMetadata,
              userType: 'stylist',
              business_name: stylistOnboardingData.business_name || `${stylistOnboardingData.first_name} ${stylistOnboardingData.last_name}`,
              headline: stylistOnboardingData.headline || '',
              bio: stylistOnboardingData.bio || '',
              years_experience: parseInt(stylistOnboardingData.experience) || 0,
              specialties: stylistOnboardingData.specialties || [],
              social_instagram: stylistOnboardingData.social_instagram || '',
              social_website: stylistOnboardingData.social_website || '',
              location: stylistOnboardingData.location || '',
              location_details: stylistOnboardingData.location_details || {},
              account_type: stylistOnboardingData.account_type || 'individual',
              business_license: stylistOnboardingData.business_license || '',
            }
          });
          console.log('✅ User type and onboarding data set in Clerk metadata');
        } catch (error) {
          console.warn('⚠️ Failed to set user type and onboarding data in Clerk metadata:', error);
        }
        console.log('✅ User already signed in, completing stylist profile creation...');
        
        // Create stylist profile directly since user is already signed in
        try {
          const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
          
          console.log('📦 Complete onboarding data being passed to createStylistUser:', stylistOnboardingData);
          
          // Use SimpleSignupService to create the stylist profile with ALL data
          const result = await SimpleSignupService.createStylistUser(user, {
            first_name: stylistOnboardingData.first_name || user.firstName || '',
            last_name: stylistOnboardingData.last_name || user.lastName || '',
            phone_number: stylistOnboardingData.phone_number || '',
            bio: stylistOnboardingData.bio || '',
            headline: stylistOnboardingData.headline || '',
            location: stylistOnboardingData.location || '',
            location_details: stylistOnboardingData.location_details || null,
            specialties: stylistOnboardingData.specialties || [],
            cover_image: coverImage,
            portfolio: portfolio,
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
            console.log('✅ Stylist profile created successfully, navigating to dashboard...');
            navigate('/stylist/dashboard');
          } else {
            console.error('❌ Failed to create stylist profile:', result.error);
            setSyncError(result.error || 'Failed to create stylist profile');
          }
        } catch (error: any) {
          console.error('❌ Error creating stylist profile:', error);
          setSyncError(error.message || 'Failed to create stylist profile');
        }
      } else {
        console.log('🧭 User not signed in, navigating to Clerk signup...');
        // Navigate to Clerk signup - onboarding data is ready
        navigate('/onboarding/stylist/signup');
      }
      
    } catch (error: any) {
      console.error('❌ Failed to save images:', error);
      setSyncError(error.message);
    } finally {
      setIsUploading(false);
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
              
              {/* Cover Image Preview */}
              {previewUrls.coverImage && (
                <div className="relative inline-block">
                  <img 
                    src={previewUrls.coverImage} 
                    alt="Cover preview" 
                    className="w-32 h-32 sm:w-40 sm:h-40 object-cover rounded-lg border border-strandly-brown/30"
                  />
                  <button
                    type="button"
                    onClick={removeCoverImage}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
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
              {previewUrls.portfolio.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                  {previewUrls.portfolio.map((url, index) => (
                    <div key={index} className="relative">
                      <img 
                        src={url} 
                        alt={`Portfolio preview ${index + 1}`} 
                        className="w-full h-24 sm:h-32 object-cover rounded-lg border border-strandly-brown/30"
                      />
                      <button
                        type="button"
                        onClick={() => removePortfolioImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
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
