/**
 * Billing Setup Component
 * Allows stylists to set up their Stripe Connect account for receiving payouts
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser, useAuth } from '@clerk/clerk-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  DollarSign,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  createConnectAccount,
  createOnboardingLink,
  createAccountSession,
  getAccountStatus,
  type AccountStatusResponse,
} from '@/lib/stripe-connect-client';
import { useStylistData } from '@/hooks/useStylistData';
import { loadConnectAndInitialize } from '@stripe/connect-js/pure';
import { stripeConfig } from '@/lib/stripe/config';

export const BillingSetup: React.FC = () => {
  const { user } = useUser();
  const { getToken, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { stylistData } = useStylistData();

  const [accountStatus, setAccountStatus] = useState<AccountStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectInitializing, setConnectInitializing] = useState(false);
  const connectContainerRef = useRef<HTMLDivElement | null>(null);
  const connectInstanceRef = useRef<any>(null);
  const embeddedComponentRef = useRef<any>(null);

  const loadAccountStatus = useCallback(async () => {
    if (!stylistData?.stylist?.id || !user) return;

    try {
      setLoading(true);
      setError(null);

      const token = await getToken({ template: 'stripe-api' });
      if (!token) {
        throw new Error('Not authenticated');
      }

      const status = await getAccountStatus(stylistData.stylist.id, token);
      setAccountStatus(status);
    } catch (err) {
      console.error('Failed to load account status:', err);
      if (err instanceof Error && err.message.includes('403')) {
        setError('Your session has expired. Please log in again.');
        toast({
          variant: 'destructive',
          title: 'Session Expired',
          description: 'You have been signed out. Please log in again.',
        });
        signOut(() => navigate('/sign-in'));
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load account status');
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to load billing account status',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [stylistData?.stylist?.id, user, getToken, toast]);

  useEffect(() => {
    if (stylistData?.stylist?.id) {
      loadAccountStatus();
    }
  }, [stylistData?.stylist?.id, loadAccountStatus]);

  const initializeEmbeddedOnboarding = useCallback(async () => {
    if (!stylistData?.stylist?.id || !user) return;

    if (!stripeConfig.publishableKey) {
      setError('Stripe publishable key is not configured.');
      return;
    }

    try {
      setConnectInitializing(true);
      setError(null);

      const token = await getToken({ template: 'stripe-api' });
      if (!token) {
        throw new Error('Not authenticated');
      }

      const session = await createAccountSession(
        {
          stylistId: stylistData.stylist.id,
          components: {
            account_onboarding: { enabled: true },
          },
        },
        token
      );

      const connectInstance = await loadConnectAndInitialize({
        publishableKey: stripeConfig.publishableKey,
        fetchClientSecret: async () => session.clientSecret,
        fonts: [
          {
            cssSrc: 'https://fonts.googleapis.com/css2?family=Prata&display=swap',
          },
          {
            cssSrc: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&display=swap',
          },
        ],
        appearance: {
          theme: 'flat',
          variables: {
            colorPrimary: '#6B3F1D',
            colorBackground: '#ffffff',
            colorText: '#261a10', // cocoa-brown
            fontFamily: '"Open Sans", system-ui, sans-serif',
            borderRadius: '12px',
            colorDanger: '#ef4444',
          },
        } as any,
      });

      connectInstanceRef.current = connectInstance;

      if (connectContainerRef.current) {
        // Clear the container before mounting the new component
        connectContainerRef.current.innerHTML = '';

        const onboardingComponent = connectInstance.create('account-onboarding');

        embeddedComponentRef.current = onboardingComponent;
        connectContainerRef.current.appendChild(onboardingComponent);
      }
    } catch (err) {
      console.error('Failed to initialize embedded onboarding:', err);
      setError('Failed to initialize embedded onboarding form. Please try the "Open in Stripe" button.');
    } finally {
      setConnectInitializing(false);
    }
  }, [getToken, stylistData?.stylist?.id, stripeConfig.publishableKey, user]);

  useEffect(() => {
    const hasAccount = accountStatus?.hasAccount;
    const isReady = accountStatus?.isReady;

    if (!hasAccount || isReady) return;
    if (!stylistData?.stylist?.id || !stripeConfig.publishableKey) return;

    initializeEmbeddedOnboarding();

    return () => {
      if (embeddedComponentRef.current) {
        embeddedComponentRef.current.unmount?.();
        embeddedComponentRef.current.destroy?.();
        embeddedComponentRef.current = null;
      }
      connectInstanceRef.current = null;
    };
  }, [accountStatus?.hasAccount, accountStatus?.isReady, stylistData?.stylist?.id, initializeEmbeddedOnboarding, stripeConfig.publishableKey]);


  const handleCreateAccount = async () => {
    if (!stylistData?.stylist?.id || !user) return;

    try {
      setCreating(true);
      setError(null);

      const token = await getToken({ template: 'stripe-api' });
      if (!token) {
        throw new Error('Not authenticated');
      }

      const email = user.emailAddresses?.[0]?.emailAddress || user.primaryEmailAddress?.emailAddress;
      if (!email) {
        throw new Error('Email address is required');
      }

      // Gather prefill data
      const businessProfile = {
        name: stylistData.stylist.business_name || `${user.firstName} ${user.lastName}`,
        url: stylistData.stylist.social_website || stylistData.stylist.social_instagram || undefined,
        mcc: '7230', // Beauty Shops and Barber Shops
      };

      const individual = {
        first_name: user.firstName || undefined,
        last_name: user.lastName || undefined,
        email: email,
        phone: stylistData.profile?.phone_number || undefined,
      };

      // Always call createConnectAccount to ensure we update the account with the latest prefill data
      // The server now handles updating existing accounts
      const account = await createConnectAccount({
        stylistId: stylistData.stylist.id,
        email: email,
        country: 'DE', // Default to Germany for now
        businessProfile,
        individual,
      }, token);

      if (account.success) {
        toast({
          title: 'Account Action',
          description: 'Stripe Connect account created or updated successfully',
        });

        // If we have an account ID, we can proceed to get the link or initialize embedded
        // refresh status to be sure
        await loadAccountStatus();

        // If account already existed, we just updated it. 
        // The embedded component should pick up changes on reload.
        if (accountStatus?.hasAccount) {
          setConnectInitializing(true); // This will trigger re-initialization of embedded component
        }
      }
    } catch (err) {
      console.error('Failed to create account:', err);
      setError(err instanceof Error ? err.message : 'Failed to create account');
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to create Stripe Connect account',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleReloadEmbeddedOnboarding = async () => {
    await initializeEmbeddedOnboarding();
  };

  const handleOpenHostedOnboarding = async () => {
    if (!stylistData?.stylist?.id || !user) return;

    try {
      setCreatingLink(true);
      const token = await getToken({ template: 'stripe-api' });
      if (!token) {
        throw new Error('Not authenticated');
      }
      setError(null); // Clear previous errors

      // First, ensure account is created/updated with latest data
      // We can't call handleCreateAccount directly because it uses state/hooks in a way that might be tricky here
      // So we'll just duplicate the update logic or extract it. 
      // Actually, calling handleCreateAccount is fine if we are careful, but it's async and updates state.
      // Let's just call the API directly to be safe and avoid state race conditions.

      // Gather prefill data (same as above)
      const businessProfile = {
        name: stylistData.stylist.business_name || `${user.firstName} ${user.lastName}`,
        url: stylistData.stylist.social_website || stylistData.stylist.social_instagram || undefined,
        mcc: '7230',
      };
      const individual = {
        first_name: user.firstName || undefined,
        last_name: user.lastName || undefined,
        email: user.emailAddresses[0]?.emailAddress,
        phone: stylistData.profile?.phone_number || undefined,
      };

      await createConnectAccount({
        stylistId: stylistData.stylist.id,
        email: user.emailAddresses[0]?.emailAddress || '',
        country: 'DE',
        businessProfile,
        individual,
      }, token);


      // Then get the link
      const result = await createOnboardingLink(
        {
          stylistId: stylistData.stylist.id,
          returnUrl: window.location.href,
          refreshUrl: window.location.href,
        },
        token
      );
      window.location.href = result.url;
    } catch (err) {
      console.error('Failed to get onboarding link:', err);
      setError('Failed to open Stripe onboarding. Please try again.');
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to start onboarding',
      });
    } finally {
      setCreatingLink(false);
    }
  };

  const handleStartOnboarding = async () => {
    await handleOpenHostedOnboarding();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-[#6B3F1D]" />
        </CardContent>
      </Card>
    );
  }

  const hasAccount = accountStatus?.hasAccount ?? false;
  const isReady = accountStatus?.isReady ?? false;
  const onboardingStatus = accountStatus?.onboardingStatus;
  const needsOnboarding = hasAccount && onboardingStatus !== 'completed';

  return (
    <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
      <CardHeader>
        <CardTitle className="font-display flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-[#6B3F1D]" />
          Billing & Payouts
        </CardTitle>
        <CardDescription>
          Set up your Stripe Connect account to receive payouts from bookings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Error Message */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* No Account */}
        {!hasAccount && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                You need to set up a billing account to receive payouts from bookings.
              </AlertDescription>
            </Alert>

            <Button
              onClick={handleCreateAccount}
              disabled={creating}
              className="w-full"
              size="lg"
            >
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Create Billing Account
                </>
              )}
            </Button>
          </div>
        )}

        {/* Account Created but Not Onboarded */}
        {hasAccount && needsOnboarding && (
          <div className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your billing account is created but needs to be completed. Complete the onboarding
                process to start receiving payouts.
              </AlertDescription>
            </Alert>

            <div className="flex items-center justify-between bg-[#6B3F1D]/5 p-3 rounded-lg border border-[#6B3F1D]/10">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-[#6B3F1D] animate-pulse" />
                <span className="text-sm font-medium text-[#6B3F1D]">Setup In Progress</span>
              </div>
              <Badge variant="outline" className="border-[#6B3F1D]/30 text-[#6B3F1D] bg-[#6B3F1D]/5">
                Action Required
              </Badge>
            </div>

            <div className="text-sm text-muted-foreground px-1">
              <p>
                Please complete the secure form below to verify your identity and bank details.
                This is required to receive payouts.
              </p>
            </div>

            <div className="space-y-4">
              <div
                className="border border-dashed border-[#6B3F1D]/30 rounded-xl p-1 bg-white min-h-[500px] relative shadow-sm overflow-hidden"
              >
                {connectInitializing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-10 backdrop-blur-sm">
                    <div className="flex flex-col items-center gap-3 text-[#6B3F1D]">
                      <Loader2 className="h-10 w-10 animate-spin" />
                      <div className="text-center">
                        <p className="font-medium">Loading secure form...</p>
                        <p className="text-xs text-muted-foreground mt-1">This may take a few seconds</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Error State for Embedded Component */}
                {error && error.includes('embedded') ? (
                  <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
                    <div className="space-y-6 max-w-md">
                      <div className="h-16 w-16 bg-[#6B3F1D]/10 rounded-full flex items-center justify-center mx-auto">
                        <AlertCircle className="h-8 w-8 text-[#6B3F1D]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-xl text-gray-900">Unable to load form</h3>
                        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                          We couldn't load the secure onboarding form here. You can complete your setup directly on Stripe's secure website instead.
                        </p>
                      </div>
                      <Button onClick={handleOpenHostedOnboarding} className="w-full bg-[#6B3F1D] hover:bg-[#5a3518] text-white h-11 shadow-md transition-all">
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Continue on Stripe
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    ref={connectContainerRef}
                    className="min-h-[500px] w-full"
                  />
                )}
              </div>

              {!error?.includes('embedded') && (
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <Button
                    onClick={handleReloadEmbeddedOnboarding}
                    disabled={connectInitializing}
                    variant="outline"
                    size="sm"
                    className="text-[#6B3F1D] border-[#6B3F1D]/20 hover:bg-[#6B3F1D]/5"
                  >
                    <RefreshCw className={`mr-2 h-3.5 w-3.5 ${connectInitializing ? 'animate-spin' : ''}`} />
                    Reload Form
                  </Button>

                  <Button
                    onClick={handleOpenHostedOnboarding}
                    disabled={creatingLink}
                    variant="ghost"
                    size="sm"
                    className="text-[#6B3F1D] hover:text-[#5a3518] hover:bg-[#6B3F1D]/5"
                  >
                    <ExternalLink className="mr-2 h-3.5 w-3.5" />
                    Open in Stripe Window
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Account Ready */}
        {hasAccount && isReady && (
          <div className="space-y-4">
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Your billing account is set up and ready to receive payouts!
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Account Status</span>
                <Badge variant="default" className="bg-green-600">
                  Active
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Charges Enabled</span>
                <Badge variant={accountStatus?.chargesEnabled ? 'default' : 'secondary'}>
                  {accountStatus?.chargesEnabled ? 'Yes' : 'No'}
                </Badge>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Payouts Enabled</span>
                <Badge variant={accountStatus?.payoutsEnabled ? 'default' : 'secondary'}>
                  {accountStatus?.payoutsEnabled ? 'Yes' : 'No'}
                </Badge>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleStartOnboarding}
                variant="outline"
                className="flex-1"
                size="sm"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Update Account
              </Button>
              <Button
                onClick={loadAccountStatus}
                variant="ghost"
                size="sm"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        )}

        {/* Info */}
        <div className="pt-4 border-t">
          <div className="flex items-start gap-3">
            <DollarSign className="h-5 w-5 text-[#6B3F1D] mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium">How it works</p>
              <p className="text-xs text-muted-foreground">
                When clients pay for bookings, 90% of the payment goes directly to your Stripe
                Connect account. The remaining 10% is retained by the platform as commission.
                Payouts are automatically processed to your bank account.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

