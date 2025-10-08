
import { useState } from 'react';

const ImagesPage = () => {
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);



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
    
    try {
      const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      
      // Save images to onboarding data
      const updatedData = {
        ...stylistOnboardingData,
        cover_image: coverImage,
        portfolio: portfolio
      };
      
      localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedData));
      
      // Navigate to signup page
      window.location.href = '/onboarding/stylist/signup';
      
    } catch (error: any) {
      console.error('❌ Failed to save images:', error);
      setSyncError(error.message);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Upload Your Images (5/6)</h2>
          
          {syncError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-600 font-body text-sm">{syncError}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="cover_image" className="block text-sm font-medium text-[#1a0f0a] mb-1">Cover Image</label>
              <input 
                id="cover_image" 
                type="file" 
                name="cover_image" 
                accept="image/*"
                onChange={handleFileChange} 
                className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none" 
              />
              <p className="text-xs text-[#6B3F1D]/70 font-body mt-1">This will be your main profile image</p>
            </div>
            
            <div>
              <label htmlFor="portfolio" className="block text-sm font-medium text-[#1a0f0a] mb-1">Portfolio Images</label>
              <input 
                id="portfolio" 
                type="file" 
                name="portfolio" 
                accept="image/*"
                multiple 
                onChange={handleFileChange} 
                className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none" 
              />
              <p className="text-xs text-[#6B3F1D]/70 font-body mt-1">Upload multiple images to showcase your work</p>
            </div>
            
            <button 
              type="submit" 
              className="w-full p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium"
            >
              Next
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ImagesPage;
