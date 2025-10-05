
import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { SimpleSignupService } from '@/lib/simple-signup-service';

const ImagesPage = () => {
  const { user } = useUser();
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const syncStylistData = async () => {
      if (user && !localStorage.getItem('stylistDataSynced')) {
        setIsSyncing(true);
        setSyncError(null);
        
        try {
          const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
          
          // Prepare complete onboarding data
          const completeData = {
            first_name: stylistOnboardingData.first_name || user.firstName || '',
            last_name: stylistOnboardingData.last_name || user.lastName || '',
            phone_number: stylistOnboardingData.phone_number || '',
            avatar: stylistOnboardingData.avatar || null,
            location: stylistOnboardingData.location || '',
            location_details: stylistOnboardingData.location_details || null,
            experience: stylistOnboardingData.experience || '',
            head_line: stylistOnboardingData.head_line || '',
            specialties: stylistOnboardingData.specialties || [],
            bio: stylistOnboardingData.bio || '',
            cover_image: null, // Will be set when user uploads
            portfolio: [] // Will be set when user uploads
          };
          
          const result = await SimpleSignupService.createStylistUser(user, completeData);
          
          if (result.success) {
            console.log('✅ Stylist data synced successfully');
            localStorage.setItem('stylistDataSynced', 'true');
          } else {
            throw new Error(result.error || 'Failed to sync stylist data');
          }
        } catch (error: any) {
          console.error('❌ Stylist data sync failed:', error);
          setSyncError(error.message);
        } finally {
          setIsSyncing(false);
        }
      }
    };

    syncStylistData();
  }, [user]);

  // Background retry mechanism for failed signups
  useEffect(() => {
    const retryFailedSignups = async () => {
      try {
        await SimpleSignupService.retryFailedSignups();
      } catch (error) {
        console.error('Background retry failed:', error);
      }
    };

    // Retry immediately
    retryFailedSignups();

    // Retry every 30 seconds
    const interval = setInterval(retryFailedSignups, 30000);
    
    return () => clearInterval(interval);
  }, []);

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
    if (!user) return;

    setIsSyncing(true);
    setSyncError(null);

    try {
      const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
      
      // Prepare complete data with images
      const completeData = {
        first_name: stylistOnboardingData.first_name || user.firstName || '',
        last_name: stylistOnboardingData.last_name || user.lastName || '',
        phone_number: stylistOnboardingData.phone_number || '',
        avatar: stylistOnboardingData.avatar || null,
        location: stylistOnboardingData.location || '',
        location_details: stylistOnboardingData.location_details || null,
        experience: stylistOnboardingData.experience || '',
        head_line: stylistOnboardingData.head_line || '',
        specialties: stylistOnboardingData.specialties || [],
        bio: stylistOnboardingData.bio || '',
        cover_image: coverImage,
        portfolio: portfolio
      };
      
      // Create stylist user and profile
      const result = await SimpleSignupService.createStylistUser(user, completeData);
      
      if (result.success) {
        console.log('✅ Complete stylist data with images synced successfully');
        
        // Clear onboarding data
        localStorage.removeItem('stylistOnboardingData');
        localStorage.removeItem('stylistDataSynced');
        
        // Redirect to search page
        window.location.href = '/search';
      } else {
        // Handle different types of failures
        if (result.retryable) {
          // Show user-friendly message for retryable errors (like Directus being down)
          setSyncError(
            'We\'re experiencing high traffic right now. Your account was created in Clerk, ' +
            'but your profile will be synced to our database shortly. You can continue using the app ' +
            'and your profile will be available soon.'
          );
          
          // Still redirect to search page since Clerk account is created
          setTimeout(() => {
            window.location.href = '/search';
          }, 3000);
        } else {
          // Show error for non-retryable failures
          throw new Error(result.error || 'Failed to sync stylist data');
        }
      }

    } catch (error: any) {
      console.error('❌ Final sync failed:', error);
      setSyncError(error.message);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Upload Your Images (5/5)</h2>
          
          {/* Sync Status */}
          {isSyncing && (
            <div className="mb-6 p-4 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md">
              <div className="flex items-center gap-2 text-[#6B3F1D]">
                <div className="w-4 h-4 border-2 border-[#6B3F1D] border-t-transparent rounded-full animate-spin"></div>
                <span className="font-body text-sm">Syncing your data...</span>
              </div>
            </div>
          )}
          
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
              disabled={isSyncing}
              className="w-full p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSyncing ? 'Syncing...' : 'Complete Setup'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ImagesPage;
