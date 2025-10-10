
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Upload, CheckCircle, AlertCircle } from 'lucide-react';

const ImagesPage = () => {
  const navigate = useNavigate();
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{
    coverImage: boolean;
    portfolio: boolean;
  }>({
    coverImage: false,
    portfolio: false
  });



  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      if (e.target.name === 'cover_image') {
        setCoverImage(e.target.files[0]);
      } else {
        setPortfolio(Array.from(e.target.files));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log('🔍 ImagesPage: Continue button clicked');
    setIsUploading(true);
    setSyncError(null);

    try {
      const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      console.log('📦 Current onboarding data before saving images:', stylistOnboardingData);
      
      // Convert files to base64 for localStorage storage
      const convertFileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };

      let coverImageBase64: string | null = null;
      let portfolioBase64: string[] = [];

      if (coverImage) {
        console.log('🔄 Converting cover image to base64...');
        coverImageBase64 = await convertFileToBase64(coverImage);
        setUploadProgress(prev => ({ ...prev, coverImage: true }));
      }

      if (portfolio.length > 0) {
        console.log('🔄 Converting portfolio images to base64...');
        portfolioBase64 = await Promise.all(portfolio.map(convertFileToBase64));
        setUploadProgress(prev => ({ ...prev, portfolio: true }));
      }
      
      // Store images as base64 in localStorage
      const updatedData = {
        ...stylistOnboardingData,
        cover_image: coverImageBase64,
        portfolio: portfolioBase64,
        cover_image_name: coverImage?.name || null,
        portfolio_names: portfolio.map(f => f.name),
        imagesReady: true
      };
      
      console.log('💾 Saving updated data to localStorage:', { ...updatedData, cover_image: coverImageBase64 ? 'base64_data_present' : null, portfolio: portfolioBase64.length });
      localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedData));
      
      console.log('🧭 Navigating to signup page...');
      // Navigate to signup page
      navigate('/onboarding/stylist/signup');
      
    } catch (error: any) {
      console.error('❌ Failed to save images:', error);
      setSyncError(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-brown-700">Strandly Account Setup</h1>
        <div className="p-4 sm:p-6 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Upload Your Images</h2>
          <p className="text-center text-sm text-[#6B3F1D]/70 mb-6">
            Images are optional - you can add them later in your profile
          </p>
          
          {syncError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <p className="text-red-600 font-body text-sm">{syncError}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="cover_image" className="block text-sm font-medium text-[#1a0f0a] mb-1 flex items-center gap-2">
                Profile Image
                {uploadProgress.coverImage && <Loader2 className="h-4 w-4 animate-spin text-[#6B3F1D]" />}
                {coverImage && !uploadProgress.coverImage && <CheckCircle className="h-4 w-4 text-green-600" />}
              </label>
              <input 
                id="cover_image" 
                type="file" 
                name="cover_image" 
                accept="image/*"
                onChange={handleFileChange}
                disabled={isUploading}
                className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed" 
              />
              <p className="text-xs text-[#6B3F1D]/70 font-body mt-1">This will be your main profile image</p>
              {coverImage && (
                <p className="text-xs text-green-600 font-body mt-1 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Selected: {coverImage.name}
                </p>
              )}
            </div>
            
            <div>
              <label htmlFor="portfolio" className="block text-sm font-medium text-[#1a0f0a] mb-1 flex items-center gap-2">
                Portfolio Images
                {uploadProgress.portfolio && <Loader2 className="h-4 w-4 animate-spin text-[#6B3F1D]" />}
                {portfolio.length > 0 && !uploadProgress.portfolio && <CheckCircle className="h-4 w-4 text-green-600" />}
              </label>
              <input 
                id="portfolio" 
                type="file" 
                name="portfolio" 
                accept="image/*"
                multiple 
                onChange={handleFileChange}
                disabled={isUploading}
                className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none disabled:bg-gray-200 disabled:cursor-not-allowed" 
              />
              <p className="text-xs text-[#6B3F1D]/70 font-body mt-1">Upload multiple images to showcase your work</p>
              {portfolio.length > 0 && (
                <p className="text-xs text-green-600 font-body mt-1 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Selected: {portfolio.length} image{portfolio.length !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            
            <div className="flex justify-between">
              <button 
                type="button" 
                onClick={() => navigate('/onboarding/stylist/bio')} 
                className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium"
              >
                Back
              </button>
              <button 
                type="submit" 
                disabled={isUploading}
                className="p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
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
