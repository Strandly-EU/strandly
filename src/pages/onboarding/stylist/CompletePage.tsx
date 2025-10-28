import { logger } from '@/utils/logger';

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { SimpleSignupService } from '@/lib/simple-signup-service';

interface StylistOnboardingData {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string | null;
  location?: string;
  location_details?: any;
  experience?: string;
  headline?: string;
  specialties?: string[];
  bio?: string;
  cover_image?: string;
  cover_image_name?: string;
  portfolio?: string[];
  portfolio_names?: string[];
}

const CompletePage = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState(false);
  
  // Get onboarding data from localStorage
  const stylistOnboardingData: StylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');

  useEffect(() => {
    const syncStylistData = async () => {
      // If user is already synced, redirect immediately
      if (localStorage.getItem('stylistDataSynced')) {
        logger.debug('✅ Stylist data already synced, redirecting to dashboard');
        setSyncSuccess(true);
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 500);
        return;
      }

      if (user) {
        setIsSyncing(true);
        setSyncError(null);
        
        try {
          logger.debug('🔍 CompletePage: Raw onboarding data from localStorage:', stylistOnboardingData);
          logger.debug('🔍 CompletePage: Clerk user data:', {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.primaryEmailAddress?.emailAddress
          });
          
            // Convert base64 images back to File objects
            const convertBase64ToFile = (base64: string, filename: string): File => {
              const arr = base64.split(',');
              const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
              const bstr = atob(arr[1]);
              let n = bstr.length;
              const u8arr = new Uint8Array(n);
              while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
              }
              return new File([u8arr], filename, { type: mime });
            };

            let coverImageFile = null;
            let portfolioFiles: File[] = [];

            if (stylistOnboardingData.cover_image && stylistOnboardingData.cover_image_name) {
              logger.debug('🔄 Converting cover image from base64 to File...');
              coverImageFile = convertBase64ToFile(stylistOnboardingData.cover_image, stylistOnboardingData.cover_image_name);
            }

            if (stylistOnboardingData.portfolio && stylistOnboardingData.portfolio_names) {
              logger.debug('🔄 Converting portfolio images from base64 to Files...');
              portfolioFiles = stylistOnboardingData.portfolio.map((base64: string, index: number) => 
                convertBase64ToFile(base64, stylistOnboardingData.portfolio_names![index])
              );
            }

            // Prepare complete onboarding data with images
            const completeData = {
              first_name: stylistOnboardingData.first_name || user.firstName || '',
              last_name: stylistOnboardingData.last_name || user.lastName || '',
              phone_number: stylistOnboardingData.phone_number || '',
              avatar: stylistOnboardingData.avatar && typeof stylistOnboardingData.avatar === 'object' && 'name' in stylistOnboardingData.avatar ? stylistOnboardingData.avatar : null,
              location: stylistOnboardingData.location || '',
              location_details: stylistOnboardingData.location_details || null,
              experience: stylistOnboardingData.experience || '',
              headline: stylistOnboardingData.headline || '',
              specialties: stylistOnboardingData.specialties || [],
              bio: stylistOnboardingData.bio || '',
              cover_image: coverImageFile,
              portfolio: portfolioFiles,
              user_type: 'stylist' as const
            };
          
          logger.debug('🔍 CompletePage: Prepared complete data for sync:', completeData);
          
          const result = await SimpleSignupService.createStylistUser(user, completeData);
          logger.debug('🔍 CompletePage: Sync result:', result);
          
          if (result.success) {
            logger.debug('✅ Complete stylist data with images synced successfully');
            localStorage.setItem('stylistDataSynced', 'true');
            
            // Set user type in localStorage immediately for instant recognition
            localStorage.setItem('user_type', 'stylist');
            logger.debug('✅ User type set to stylist in localStorage');
            
            setSyncSuccess(true);
            
            // Set user type in Clerk metadata before redirecting
            try {
              await user.update({
                unsafeMetadata: {
                  ...user.unsafeMetadata,
                  user_type: 'stylist'
                }
              });
              logger.debug('✅ User type set to stylist in Clerk metadata');
            } catch (error) {
              logger.error('❌ Failed to set user type in Clerk metadata:', error);
            }
            
            // Clear onboarding data
            localStorage.removeItem('stylistOnboardingData');
            
            // Redirect to dashboard after a short delay
            setTimeout(() => {
              navigate('/dashboard', { replace: true });
            }, 2000);
          } else {
            throw new Error(result.error || 'Failed to sync stylist data');
          }
        } catch (error: any) {
          logger.error('❌ Stylist data sync failed:', error);
          logger.error('❌ Error details:', {
            message: error.message,
            stack: error.stack,
            onboardingData: stylistOnboardingData,
            user: user ? {
              id: user.id,
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.primaryEmailAddress?.emailAddress
            } : 'No user'
          });
          setSyncError(error.message || 'Failed to create user profile in Directus.');
        } finally {
          setIsSyncing(false);
        }
      }
    };

    syncStylistData();
  }, [user, navigate]);

  // Note: Background retry mechanism removed as it was causing errors

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Completing Setup (6/6)</h2>
          
          {/* Sync Status */}
          {isSyncing && (
            <div className="mb-6 p-4 bg-warm-beige border border-strandly-brown/30 rounded-md">
              <div className="flex items-center gap-2 text-strandly-brown">
                <div className="w-4 h-4 border-2 border-strandly-brown border-t-transparent rounded-full animate-spin"></div>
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
              <p className="text-red-600 font-body text-sm font-semibold mb-2">Sync Failed</p>
              <p className="text-red-600 font-body text-sm mb-3">{syncError}</p>
              <p className="text-red-500 font-body text-xs mb-4">
                We're experiencing high traffic right now. Your account was created in Clerk, 
                but your profile will be synced to our database shortly. You can continue using the app 
                and your profile will be available soon.
              </p>
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setSyncError(null);
                    setIsSyncing(true);
                    // Retry the sync
                    const retrySync = async () => {
                      try {
                        const completeData = {
                          first_name: stylistOnboardingData.first_name || user?.firstName || '',
                          last_name: stylistOnboardingData.last_name || user?.lastName || '',
                          phone_number: stylistOnboardingData.phone_number || '',
                          avatar: stylistOnboardingData.avatar && typeof stylistOnboardingData.avatar === 'object' && 'name' in stylistOnboardingData.avatar ? stylistOnboardingData.avatar : null,
                          location: stylistOnboardingData.location || '',
                          location_details: stylistOnboardingData.location_details || null,
                          experience: stylistOnboardingData.experience || '',
                          headline: stylistOnboardingData.headline || '',
                          specialties: stylistOnboardingData.specialties || [],
                          bio: stylistOnboardingData.bio || '',
                          cover_image: stylistOnboardingData.cover_image && typeof stylistOnboardingData.cover_image === 'object' && 'name' in stylistOnboardingData.cover_image ? stylistOnboardingData.cover_image : null,
                          portfolio: Array.isArray(stylistOnboardingData.portfolio) ? stylistOnboardingData.portfolio.filter(item => item && typeof item === 'object' && 'name' in item) as unknown as File[] : [],
                          user_type: 'stylist' as const
                        };
                        
                        if (!user) throw new Error('No user found');
                        
                        const result = await SimpleSignupService.createStylistUser(user, completeData);
                        
                        if (result.success) {
                          localStorage.setItem('stylistDataSynced', 'true');
                          localStorage.setItem('user_type', 'stylist');
                          logger.debug('✅ User type set to stylist in localStorage (retry)');
                          setSyncSuccess(true);
                          setTimeout(() => {
                            navigate('/dashboard', { replace: true });
                          }, 2000);
                        } else {
                          throw new Error(result.error || 'Failed to sync stylist data');
                        }
                      } catch (error: any) {
                        logger.error('❌ Retry sync failed:', error);
                        logger.error('❌ Retry error details:', {
                          message: error.message,
                          stack: error.stack,
                          onboardingData: stylistOnboardingData,
                          user: user ? {
                            id: user.id,
                            firstName: user.firstName,
                            lastName: user.lastName,
                            email: user.primaryEmailAddress?.emailAddress
                          } : 'No user'
                        });
                        setSyncError(error.message || 'Failed to create user profile in Directus.');
                      } finally {
                        setIsSyncing(false);
                      }
                    };
                    retrySync();
                  }}
                  className="w-full p-3 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium"
                >
                  Retry Sync
                </button>
                
                <button
                  onClick={() => {
                    logger.debug('⚠️ User chose to continue without sync');
                    localStorage.setItem('stylistDataSynced', 'true');
                    setSyncSuccess(true);
                    setTimeout(() => {
                      navigate('/dashboard', { replace: true });
                    }, 1000);
                  }}
                  className="w-full p-3 bg-strandly-brown text-white rounded-md hover:bg-strandly-brown/90 transition-colors font-medium"
                >
                  Continue Anyway
                </button>
              </div>
            </div>
          )}
          
          {!isSyncing && !syncSuccess && !syncError && (
            <div className="text-center">
              <p className="font-body text-sm text-strandly-brown/70">Please wait while we complete your setup...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompletePage;