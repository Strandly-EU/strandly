/**
 * Connect Onboarding Page
 * Allows stylists to set up Stripe Connect accounts for receiving payouts
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useStripeConnect, type ConnectAccountStatus } from '@/hooks/useStripeConnect';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useUser } from '@clerk/clerk-react';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  DollarSign,
  Shield,
  Clock,
} from 'lucide-react';

const ConnectOnboarding: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useUser();
  const { showSuccess, showError } = useToastSimple();
  const {
    loading,
    error,
    createConnectAccount,
    getOnboardingLink,
    checkAccountStatus,
  } = useStripeConnect();

  const [accountStatus, setAccountStatus] = useState<ConnectAccountStatus | null>(null);
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isGettingLink, setIsGettingLink] = useState(false);
  const [onboardingUrl, setOnboardingUrl] = useState<string | null>(null);

  const isReturn = searchParams.get('return') === 'true';
  const isRefresh = searchParams.get('refresh') === 'true';

  // Check account status on mount and when returning from Stripe
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const status = await checkAccountStatus();
        setAccountStatus(status);
      } catch (err) {
        console.error('Error checking account status:', err);
      }
    };

    fetchStatus();
  }, [checkAccountStatus, isReturn, isRefresh]);

  // Handle return from Stripe onboarding
  useEffect(() => {
    if (isReturn || isRefresh) {
      const refreshStatus = async () => {
        try {
          const status = await checkAccountStatus();
          setAccountStatus(status);
          if (status.isReady) {
            showSuccess('Payment account setup completed successfully!');
          }
        } catch (err) {
          console.error('Error refreshing status:', err);
        }
      };

      refreshStatus();
    }
  }, [isReturn, isRefresh, checkAccountStatus, showSuccess]);

  const handleCreateAccount = async () => {
    if (!user?.primaryEmailAddress?.emailAddress) {
      showError('Email address is required to create a payment account');
      return;
    }

    setIsCreatingAccount(true);
    try {
      await createConnectAccount(user.primaryEmailAddress.emailAddress);
      showSuccess('Payment account created successfully!');
      
      // Refresh status
      const status = await checkAccountStatus();
      setAccountStatus(status);
    } catch (err: any) {
      showError(err.message || 'Failed to create payment account');
    } finally {
      setIsCreatingAccount(false);
    }
  };

  const handleStartOnboarding = async () => {
    setIsGettingLink(true);
    try {
      const returnUrl = `${window.location.origin}/dashboard/connect-onboarding?return=true`;
      const refreshUrl = `${window.location.origin}/dashboard/connect-onboarding?refresh=true`;
      
      const url = await getOnboardingLink(returnUrl, refreshUrl);
      setOnboardingUrl(url);
      
      // Redirect to Stripe onboarding
      window.location.href = url;
    } catch (err: any) {
      showError(err.message || 'Failed to get onboarding link');
      setIsGettingLink(false);
    }
  };

  const getStatusBadge = () => {
    if (!accountStatus?.hasAccount) {
      return <Badge variant="outline">Not Set Up</Badge>;
    }

    switch (accountStatus.onboardingStatus) {
      case 'completed':
        return <Badge className="bg-green-500">Ready</Badge>;
      case 'in_progress':
        return <Badge className="bg-yellow-500">In Progress</Badge>;
      case 'failed':
        return <Badge variant="destructive">Failed</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard')}
            className="mb-4"
          >
            ← Back to Dashboard
          </Button>
          <h1 className="text-4xl font-display text-foreground mb-2">
            Payment Account Setup
          </h1>
          <p className="text-lg text-foreground/70 font-body">
            Set up your Stripe Connect account to receive payments from bookings
          </p>
        </div>

        {/* Status Card */}
        {accountStatus && (
          <Card className="mb-6 bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-display">Account Status</CardTitle>
                {getStatusBadge()}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  {accountStatus.chargesEnabled ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="font-body">
                    Charges Enabled: {accountStatus.chargesEnabled ? 'Yes' : 'No'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {accountStatus.payoutsEnabled ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="font-body">
                    Payouts Enabled: {accountStatus.payoutsEnabled ? 'Yes' : 'No'}
                  </span>
                </div>
                {accountStatus.isReady && (
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-800">Account Ready</AlertTitle>
                    <AlertDescription className="text-green-700">
                      Your payment account is fully set up and ready to receive payouts!
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Content */}
        {!accountStatus?.hasAccount ? (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader>
              <CardTitle className="font-display">Get Started</CardTitle>
              <CardDescription className="font-body">
                Create a Stripe Connect account to start receiving payments
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Shield className="w-6 h-6 text-[#6B3F1D] mt-1" />
                  <div>
                    <h3 className="font-display font-semibold mb-1">Secure & Trusted</h3>
                    <p className="text-sm text-foreground/70 font-body">
                      Powered by Stripe, the industry leader in payment processing
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <DollarSign className="w-6 h-6 text-[#6B3F1D] mt-1" />
                  <div>
                    <h3 className="font-display font-semibold mb-1">Immediate Payouts</h3>
                    <p className="text-sm text-foreground/70 font-body">
                      Receive 90% of each booking payment immediately to your bank account
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-6 h-6 text-[#6B3F1D] mt-1" />
                  <div>
                    <h3 className="font-display font-semibold mb-1">Quick Setup</h3>
                    <p className="text-sm text-foreground/70 font-body">
                      Complete setup in just a few minutes
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleCreateAccount}
                disabled={isCreatingAccount || loading}
                className="w-full"
                size="lg"
                variant="hero"
              >
                {isCreatingAccount ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Create Payment Account
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ) : !accountStatus.isReady ? (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader>
              <CardTitle className="font-display">Complete Your Setup</CardTitle>
              <CardDescription className="font-body">
                Finish setting up your payment account to start receiving payouts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {accountStatus.currentlyDue && accountStatus.currentlyDue.length > 0 && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Additional Information Required</AlertTitle>
                  <AlertDescription>
                    Please complete the onboarding process to enable payouts.
                  </AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleStartOnboarding}
                disabled={isGettingLink || loading}
                className="w-full"
                size="lg"
                variant="hero"
              >
                {isGettingLink ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    Complete Setup
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>

              <p className="text-sm text-foreground/70 text-center font-body">
                You'll be redirected to Stripe to complete your account setup
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-[#e7cfb1] border-[#6B3F1D]/30">
            <CardHeader>
              <CardTitle className="font-display">All Set!</CardTitle>
              <CardDescription className="font-body">
                Your payment account is ready to receive payouts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertTitle className="text-green-800">Account Active</AlertTitle>
                <AlertDescription className="text-green-700">
                  You'll receive 90% of each booking payment immediately to your connected bank account.
                  The platform retains 10% as commission.
                </AlertDescription>
              </Alert>

              <div className="pt-4">
                <Button
                  onClick={() => navigate('/dashboard')}
                  variant="hero-outline"
                  className="w-full"
                >
                  Back to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Info Card */}
        <Card className="mt-6 bg-[#e7cfb1] border-[#6B3F1D]/30">
          <CardHeader>
            <CardTitle className="font-display text-lg">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm font-body text-foreground/80">
              <p>
                <strong>1. Create Account:</strong> We'll create a secure Stripe Connect account for you
              </p>
              <p>
                <strong>2. Complete Onboarding:</strong> Provide your business and bank details through Stripe's secure form
              </p>
              <p>
                <strong>3. Receive Payments:</strong> When clients pay for bookings, 90% is immediately transferred to your account
              </p>
              <p>
                <strong>Commission:</strong> Strandly retains 10% of each transaction as a platform fee
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ConnectOnboarding;

