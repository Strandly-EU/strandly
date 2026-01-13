/**
 * Booking Checkout Page
 * Complete checkout flow with Stripe payment integration
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Elements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { useUser, useAuth } from '@clerk/clerk-react';
import { stripeConfig } from '@/lib/stripe/config';
import { createBookingWithPayment, type CreateBookingData } from '@/hooks/useBookings';
import { CheckoutForm } from '@/components/payment/CheckoutForm';
import { PaymentSummary } from '@/components/payment/PaymentSummary';
import { SecurePaymentBadge } from '@/components/payment/SecurePaymentBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const stripePromise = loadStripe(stripeConfig.publishableKey);

interface BookingCheckoutState {
  bookingData: CreateBookingData;
  stylistName: string;
}

export const BookingCheckout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUser();
  const { getToken } = useAuth();
  const { toast } = useToast();

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get booking data from navigation state
  const bookingState = location.state as BookingCheckoutState | null;

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!bookingState?.bookingData) {
      toast({
        variant: 'destructive',
        title: 'No Booking Data',
        description: 'Please start a new booking.',
      });
      navigate('/booking');
      return;
    }

    // Create booking and payment intent
    initializePayment();
  }, [user, bookingState]);

  const initializePayment = async () => {
    if (!bookingState || !user) {
      setError('Missing booking information or user not authenticated');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const result = await createBookingWithPayment(
        bookingState.bookingData,
        user,
        getToken
      );

      if (!result?.clientSecret) {
        throw new Error('Failed to create payment intent: No client secret returned');
      }

      setBookingId(result.booking.id);
      setClientSecret(result.clientSecret);
    } catch (err) {
      console.error('Payment initialization error:', err);
      let errorMessage = err instanceof Error ? err.message : 'Failed to initialize payment';

      // Graceful handling for missing billing setup
      if (errorMessage.includes('connected account') ||
        errorMessage.includes('onboarding') ||
        errorMessage.includes('stripe_account_missing')) {
        errorMessage = 'This stylist is not fully set up to accept payments yet. Please contact them directly to book.';
      }

      setError(errorMessage);

      toast({
        variant: 'destructive',
        title: 'Booking Unavailable',
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = (paymentIntentId: string) => {
    navigate(`/booking/success?booking_id=${bookingId}&payment_intent=${paymentIntentId}`);
  };

  const handlePaymentError = (error: Error) => {
    console.error('Payment failed:', error);
    toast({
      variant: 'destructive',
      title: 'Payment Failed',
      description: error.message || 'Please check your payment details and try again.',
    });
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 animate-spin text-[#6B3F1D] mb-4" />
            <h3 className="text-lg font-semibold mb-2">Preparing Checkout</h3>
            <p className="text-sm text-muted-foreground text-center">
              Setting up your secure payment...
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error || !clientSecret || !bookingState) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="py-12">
            <div className="text-center space-y-4">
              <h3 className="text-lg font-semibold text-destructive">
                Unable to Load Checkout
              </h3>
              <p className="text-sm text-muted-foreground">
                {error || 'Missing booking information'}
              </p>
              <div className="flex flex-col gap-2">
                <Button onClick={() => navigate('/booking')} className="w-full">
                  Start New Booking
                </Button>
                <Button variant="outline" onClick={handleBack} className="w-full">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Go Back
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={handleBack}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-3xl font-display font-bold">Secure Checkout</h1>
          <p className="text-muted-foreground">Complete your booking payment</p>
        </div>

        {/* Main Content */}
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column: Payment Summary */}
          <div className="space-y-6">
            <PaymentSummary
              services={bookingState.bookingData.services}
              stylistName={bookingState.stylistName}
              appointmentDate={bookingState.bookingData.appointmentDate}
              appointmentTime={bookingState.bookingData.appointmentTime}
              discountAmount={bookingState.bookingData.discountAmount}
              promoCode={bookingState.bookingData.promoCode}
            />

            {/* Security Badge */}
            <SecurePaymentBadge variant="full" />
          </div>

          {/* Right Column: Payment Form */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
              </CardHeader>
              <CardContent>
                {clientSecret && (
                  <Elements
                    stripe={stripePromise}
                    options={{
                      clientSecret,
                      appearance: {
                        theme: 'stripe',
                        variables: {
                          colorPrimary: '#6B3F1D',
                          colorBackground: '#ffffff',
                          colorText: '#1a1a1a',
                        }
                      },
                      loader: 'auto'
                    }}
                  >
                    <CheckoutForm
                      clientSecret={clientSecret}
                      amount={Math.round(bookingState.bookingData.totalAmount * 100)} // Convert euros to cents
                      currency="EUR"
                      onSuccess={handlePaymentSuccess}
                      onError={handlePaymentError}
                      returnUrl={`${window.location.origin}/booking/success?booking_id=${bookingId}`}
                      showSavePaymentMethod={true}
                    />
                  </Elements>
                )}
              </CardContent>
            </Card>

            {/* Additional Info */}
            <div className="mt-4 text-xs text-muted-foreground text-center">
              <p>
                By completing this payment, you agree to our{' '}
                <a href="/terms" className="underline hover:text-foreground">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="/privacy" className="underline hover:text-foreground">
                  Privacy Policy
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            Need help with your booking?
          </p>
          <Button variant="link" onClick={() => navigate('/support')}>
            Contact Support
          </Button>
        </div>
      </div>
    </div>
  );
};
