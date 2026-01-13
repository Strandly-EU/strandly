/**
 * Payment Cancelled Page
 * Displays message when payment is cancelled or fails
 */

import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';

export const PaymentCancelled: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const bookingId = searchParams.get('booking_id');

  useEffect(() => {
    // Track cancelled payment (analytics)
    console.log('Payment cancelled:', { bookingId });
  }, [bookingId]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardContent className="pt-12 pb-8">
          {/* Error Icon */}
          <div className="flex justify-center mb-6">
            <div className="rounded-full bg-red-100 p-4">
              <XCircle className="h-16 w-16 text-red-600" />
            </div>
          </div>

          {/* Cancel Message */}
          <div className="text-center space-y-3 mb-8">
            <h1 className="text-3xl font-display font-bold text-foreground">
              Payment Cancelled
            </h1>
            <p className="text-lg text-muted-foreground">
              Your payment was not processed
            </p>
            <p className="text-sm text-muted-foreground">
              No charges have been made to your account.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <Button
              className="w-full"
              size="lg"
              onClick={() => navigate(-1)}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/search')}
              className="w-full"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Browse Other Stylists
            </Button>
          </div>

          {/* Support */}
          <div className="mt-8 pt-6 border-t text-center">
            <p className="text-sm text-muted-foreground">
              Having trouble paying?{' '}
              <a href="/support" className="text-[#6B3F1D] hover:underline font-medium">
                Contact Support
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
