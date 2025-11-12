/**
 * Checkout Form Component
 * Stripe payment form with Elements integration
 */

import React, { useState } from 'react';
import { PaymentElement } from '@stripe/react-stripe-js';
import { useStripeCheckout } from '@/hooks/useStripeCheckout';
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
  returnUrl,
  showSavePaymentMethod = true,
}) => {
  const [savePaymentMethod, setSavePaymentMethod] = useState(false);
  
  const {
    processPayment,
    isProcessing,
    error,
    success,
    isReady,
  } = useStripeCheckout({
    onSuccess,
    onError,
    returnUrl,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isReady || isProcessing) {
      return;
    }

    await processPayment(clientSecret);
  };

  // Format amount for display
  const formattedAmount = new Intl.NumberFormat('en-EU', {
    style: 'currency',
    currency,
  }).format(amount);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Element */}
      <div className="space-y-4">
        <PaymentElement
          options={{
            layout: 'tabs',
            defaultValues: {
              billingDetails: {
                // Can be pre-filled from user profile
              },
            },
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
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error.userMessage}</AlertDescription>
        </Alert>
      )}

      {/* Success Display */}
      {success && (
        <Alert className="bg-green-50 border-green-200">
          <AlertDescription className="text-green-800">
            Payment successful! Redirecting...
          </AlertDescription>
        </Alert>
      )}

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full"
        disabled={!isReady || isProcessing || success}
        size="lg"
      >
        {isProcessing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing Payment...
          </>
        ) : success ? (
          'Payment Successful!'
        ) : (
          <>
            <Lock className="mr-2 h-4 w-4" />
            Pay {formattedAmount}
          </>
        )}
      </Button>

      {/* Security Notice */}
      <div className="text-center text-xs text-muted-foreground">
        <Lock className="inline h-3 w-3 mr-1" />
        Your payment information is encrypted and secure
      </div>
    </form>
  );
};
