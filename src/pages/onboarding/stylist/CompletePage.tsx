import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { SimpleSignupService } from '@/lib/simple-signup-service';

const CompletePage = () => {
  const { user } = useUser();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState(false);

  useEffect(() => {
    const syncStylistData = async () => {
      if (user && !localStorage.getItem('stylistDataSynced')) {
        setIsSyncing(true);
        setSyncError(null);
        
        try {
          const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
          
          // Prepare complete onboarding data with images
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
            cover_image: stylistOnboardingData.cover_image || null,
            portfolio: stylistOnboardingData.portfolio || []
          };
          
          const result = await SimpleSignupService.createStylistUser(user, completeData);
          
          if (result.success) {
            console.log('✅ Complete stylist data with images synced successfully');
            localStorage.setItem('stylistDataSynced', 'true');
            setSyncSuccess(true);
            
            // Clear onboarding data
            localStorage.removeItem('stylistOnboardingData');
            
            // Redirect to search page after a short delay
            setTimeout(() => {
              window.location.href = '/search';
            }, 2000);
          } else {
            throw new Error(result.error || 'Failed to sync stylist data');
          }
        } catch (error: any) {
          console.error('❌ Stylist data sync failed:', error);
          setSyncError(error.message);
        } finally {
          setIsSyncing(false);
        }
      } else if (localStorage.getItem('stylistDataSynced')) {
        // Already synced, redirect immediately
        setSyncSuccess(true);
        setTimeout(() => {
          window.location.href = '/search';
        }, 1000);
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

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Completing Setup (6/6)</h2>
          
          {/* Sync Status */}
          {isSyncing && (
            <div className="mb-6 p-4 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md">
              <div className="flex items-center gap-2 text-[#6B3F1D]">
                <div className="w-4 h-4 border-2 border-[#6B3F1D] border-t-transparent rounded-full animate-spin"></div>
                <span className="font-body text-sm">Syncing your data...</span>
              </div>
            </div>
          )}
          
          {syncSuccess && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
              <div className="flex items-center gap-2 text-green-600">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="font-body text-sm">Setup complete! Redirecting...</span>
              </div>
            </div>
          )}
          
          {syncError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-600 font-body text-sm">{syncError}</p>
              <p className="text-red-500 font-body text-xs mt-2">
                We're experiencing high traffic right now. Your account was created in Clerk, 
                but your profile will be synced to our database shortly. You can continue using the app 
                and your profile will be available soon.
              </p>
            </div>
          )}
          
          {!isSyncing && !syncSuccess && !syncError && (
            <div className="text-center">
              <p className="font-body text-sm text-[#6B3F1D]/70">Please wait while we complete your setup...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompletePage;
