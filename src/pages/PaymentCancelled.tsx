/**
 * Payment Cancelled Page
 * Displays message when payment is cancelled
 */

import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { XCircle, ArrowLeft, Phone, Mail } from 'lucide-react';

export const PaymentCancelled: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const bookingId = searchParams.get('booking_id');

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardContent className="pt-12 pb-8">
          {/* Cancel Icon */}
          <div className="flex justify-center mb-6">
            <div className="rounded-full bg-orange-100 p-4">
              <XCircle className="h-16 w-16 text-orange-600" />
            </div>
          </div>

          {/* Cancel Message */}
          <div className="text-center space-y-3 mb-8">
            <h1 className="text-3xl font-display font-bold text-foreground">
              Payment Cancelled
            </h1>
            <p className="text-lg text-muted-foreground">
              Your booking has not been confirmed
            </p>
          </div>

          {/* Explanation */}
          <div className="bg-muted/30 rounded-lg p-6 mb-8">
            <p className="text-center text-muted-foreground">
              No charges have been made to your payment method.
              Your booking slot has been temporarily reserved and will expire in 10 minutes
              if payment is not completed.
            </p>
          </div>

          {/* What's Next */}
          <div className="space-y-4 mb-8">
            <h3 className="font-semibold text-center">What would you like to do?</h3>
            
            <div className="grid gap-3">
              <Button
                className="w-full justify-start"
                size="lg"
                onClick={() => {
                  if (bookingId) {
                    navigate(`/booking/${bookingId}/checkout`);
                  } else {
                    navigate('/booking');
                  }
                }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Try Payment Again
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start"
                size="lg"
                onClick={() => navigate('/services')}
              >
                Choose Different Services
              </Button>

              <Button
                variant="outline"
                className="w-full justify-start"
                size="lg"
                onClick={() => navigate('/dashboard')}
              >
                Return to Dashboard
              </Button>
            </div>
          </div>

          {/* Support Section */}
          <div className="border-t pt-6 space-y-4">
            <h3 className="font-semibold text-center">Need Help?</h3>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-4 bg-background border rounded-lg">
                <Phone className="h-5 w-5 text-[#6B3F1D] mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Call Us</p>
                  <p className="text-sm text-muted-foreground">
                    +1 (555) 123-4567
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-background border rounded-lg">
                <Mail className="h-5 w-5 text-[#6B3F1D] mt-0.5" />
                <div>
                  <p className="font-medium text-sm">Email Us</p>
                  <p className="text-sm text-muted-foreground">
                    support@strandly.com
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Common Issues */}
          <div className="mt-8 p-4 bg-muted/30 rounded-lg">
            <p className="text-sm font-medium mb-2">Common reasons for payment cancellation:</p>
            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
              <li>Payment window closed or timed out</li>
              <li>Card authentication was cancelled</li>
              <li>Browser back button was pressed</li>
              <li>Network connection was interrupted</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
