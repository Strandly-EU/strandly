/**
 * Payment Success Page
 * Displays confirmation after successful payment
 */

import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { CheckCircle2, Calendar, ArrowRight, Download } from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import { buildBookingApiUrl } from '@/lib/api-config';

export const PaymentSuccess: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { getToken } = useAuth();

  const paymentIntentId = searchParams.get('payment_intent');
  const bookingId = searchParams.get('booking_id');

  useEffect(() => {
    // Track successful payment (analytics)
    console.log('Payment successful:', { paymentIntentId, bookingId });
  }, [paymentIntentId, bookingId]);

  const handleDownloadReceipt = async () => {
    if (!bookingId) {
      toast({
        variant: 'destructive',
        title: 'Receipt unavailable',
        description: 'Booking information was not provided.',
      });
      return;
    }

    try {
      const token = await getToken({ template: 'stripe-api' });
      
      // First try to get the booking details which might contain the receipt URL
      const bookingRes = await fetch(buildBookingApiUrl(`/bookings/${bookingId}`), {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      });

      if (bookingRes.ok) {
        const bookingData = await bookingRes.json();
        if (bookingData.booking && bookingData.booking.receipt_url) {
          window.open(bookingData.booking.receipt_url, '_blank');
          return;
        }
      }

      // Fallback to the receipt endpoint if receipt_url is missing in booking object
      const res = await fetch(buildBookingApiUrl(`/bookings/${bookingId}/receipt?redirect=false`), {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json'
        }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Failed to get receipt: ${res.statusText}`);
      }

      const data = await res.json();
      if (data.url) {
        window.open(data.url, '_blank');
      } else {
        throw new Error('Receipt URL not found');
      }
    } catch (error) {
      console.error('Receipt download error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Could not download receipt';
      toast({
        variant: 'destructive',
        title: 'Error',
        description: errorMessage,
      });
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardContent className="pt-12 pb-8">
          {/* Success Icon */}
          <div className="flex justify-center mb-6">
            <div className="rounded-full bg-green-100 p-4">
              <CheckCircle2 className="h-16 w-16 text-green-600" />
            </div>
          </div>

          {/* Success Message */}
          <div className="text-center space-y-3 mb-8">
            <h1 className="text-3xl font-display font-bold text-foreground">
              Payment Successful!
            </h1>
            <p className="text-lg text-muted-foreground">
              Your booking has been confirmed
            </p>
          </div>

          {/* Booking Details */}
          {bookingId && (
            <div className="bg-muted/30 rounded-lg p-6 mb-8">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Booking ID</span>
                  <span className="font-mono font-medium">#{bookingId}</span>
                </div>
                {paymentIntentId && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Payment ID</span>
                    <span className="font-mono text-xs">{paymentIntentId.substring(0, 20)}...</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Confirmation Details */}
          <div className="space-y-4 mb-8">
            <div className="flex items-start gap-3 p-4 bg-background border rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <p className="font-medium">Confirmation email sent</p>
                <p className="text-sm text-muted-foreground">
                  We've sent a confirmation email with all the details of your booking.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-background border rounded-lg">
              <Calendar className="h-5 w-5 text-[#6B3F1D] mt-0.5" />
              <div>
                <p className="font-medium">Added to calendar</p>
                <p className="text-sm text-muted-foreground">
                  Your appointment has been added to your calendar with a reminder.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              className="flex-1"
              size="lg"
              onClick={() => {
                navigate('/appointments?tab=appointments');
              }}
            >
              View Appointments
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={handleDownloadReceipt}
            >
              <Download className="mr-2 h-4 w-4" />
              Download Receipt
            </Button>
          </div>

          <div className="mt-6 text-center">
            <Button
              variant="link"
              onClick={() => navigate('/')}
            >
              Return to Home
            </Button>
          </div>

          {/* Support */}
          <div className="mt-8 pt-6 border-t text-center">
            <p className="text-sm text-muted-foreground">
              Questions about your booking?{' '}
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
