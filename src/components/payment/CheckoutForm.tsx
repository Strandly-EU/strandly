/**
 * Checkout Form Component
 * Stripe payment form with Elements integration
 */

import React, { useState, useEffect } from 'react';
import { PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Lock, AlertCircle } from 'lucide-react';

interface CheckoutFormProps {
  clientSecret: string;
  amount: number;
  currency?: string;
  onSuccess?: (paymentIntentId: string) => void;
  onError?: (error: Error) => void;
  returnUrl?: string;
  showSavePaymentMethod?: boolean;
}

export const CheckoutForm: React.FC<CheckoutFormProps> = ({
  clientSecret,
  amount,
  currency = 'EUR',
  onSuccess,
  onError,
  returnUrl = `${window.location.origin}/booking/success`,
  showSavePaymentMethod = true,
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [savePaymentMethod, setSavePaymentMethod] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!stripe) {
      return;
    }

    // Check if the client secret is valid
    if (!clientSecret) {
      setError('Missing payment information. Please try again.');
      setIsLoading(false);
      return;
    }

    // Check if the payment intent is still valid
    stripe.retrievePaymentIntent(clientSecret).then(({ paymentIntent }) => {
      setIsLoading(false);
      
      switch (paymentIntent?.status) {
        case 'succeeded':
          setError('Payment already succeeded!');
          onSuccess?.(paymentIntent.id);
          break;
        case 'processing':
          setError('Your payment is processing.');
          break;
        case 'requires_payment_method':
          setError('Your payment was not successful, please try again.');
          break;
        default:
          setError(null);
          break;
      }
    });
  }, [clientSecret, onSuccess, stripe]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
          payment_method_data: {
            billing_details: {
              // Add any pre-filled billing details here
            },
          },
        },
        redirect: 'if_required',
      });

      if (stripeError) {
        throw stripeError;
      }

      if (paymentIntent) {
        switch (paymentIntent.status) {
          case 'succeeded':
            onSuccess?.(paymentIntent.id);
            break;
          case 'processing':
            setError('Your payment is processing.');
            break;
          case 'requires_payment_method':
            setError('Your payment was not successful, please try again.');
            break;
          default:
            setError('Something went wrong.');
            break;
        }
      }
    } catch (err) {
      console.error('Payment error:', err);
      const message = err instanceof Error ? err.message : 'Payment failed';
      setError(message);
      onError?.(new Error(message));
    } finally {
      setIsProcessing(false);
    }
  };

  // Format amount for display
  const formattedAmount = new Intl.NumberFormat('en-EU', {
    style: 'currency',
    currency,
  }).format(amount / 100); // Convert from cents

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-sm text-muted-foreground">Loading payment form...</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Element */}
      <div className="space-y-4">
        <PaymentElement
          options={{
            layout: 'tabs',
            defaultValues: {
              billingDetails: {
                // Pre-fill with user details if available
              },
            },
          }}
          onChange={(event) => {
            // Handle any validation errors from the PaymentElement
            if (event.complete) {
              setError(null);
            }
          }}
        />
      </div>

      {/* Save Payment Method Option */}
      {showSavePaymentMethod && (
        <div className="flex items-center space-x-2">
          <Checkbox
            id="save-payment"
            checked={savePaymentMethod}
            onCheckedChange={(checked) => setSavePaymentMethod(checked as boolean)}
            disabled={isProcessing}
          />
          <label
            htmlFor="save-payment"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Save this payment method for future bookings
          </label>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={!stripe || isProcessing || isLoading}
        className="w-full mt-4"
        size="lg"
      >
        {isProcessing || isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Lock className="mr-2 h-4 w-4" />
            Pay {formattedAmount}
          </>
        )}
      </Button>

      <div className="text-xs text-muted-foreground mt-2 text-center">
        Your payment is secure and encrypted
      </div>
    </form>
  );
};
