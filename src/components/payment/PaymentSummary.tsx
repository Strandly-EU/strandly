/**
 * Payment Summary Component
 * Displays booking details and pricing breakdown
 */

import React from 'react';
import { formatCurrency } from '@/lib/stripe/config';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, User, Scissors } from 'lucide-react';

interface ServiceItem {
  id: string;
  name: string;
  price: number;
  duration: number;
}

interface PaymentSummaryProps {
  services: ServiceItem[];
  stylistName: string;
  appointmentDate: string;
  appointmentTime: string;
  discountAmount?: number;
  promoCode?: string;
  currency?: string;
  className?: string;
}

export const PaymentSummary: React.FC<PaymentSummaryProps> = ({
  services,
  stylistName,
  appointmentDate,
  appointmentTime,
  discountAmount = 0,
  promoCode,
  currency = 'eur',
  className,
}) => {
  // Calculate totals
  const subtotal = services.reduce((sum, service) => sum + service.price, 0);
  const total = subtotal - discountAmount;
  const totalDuration = services.reduce((sum, service) => sum + service.duration, 0);

  // Format date
  const formattedDate = new Date(appointmentDate).toLocaleDateString('en-EU', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Scissors className="h-5 w-5" />
          Booking Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Appointment Details */}
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <User className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Stylist</p>
              <p className="text-sm text-muted-foreground">{stylistName}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Date</p>
              <p className="text-sm text-muted-foreground">{formattedDate}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div>
              <p className="text-sm font-medium">Time</p>
              <p className="text-sm text-muted-foreground">
                {appointmentTime} ({totalDuration} minutes)
              </p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Services */}
        <div className="space-y-3">
          <p className="text-sm font-semibold">Services</p>
          {services.map((service) => (
            <div key={service.id} className="flex justify-between items-start">
              <div className="flex-1">
                <p className="text-sm font-medium">{service.name}</p>
                <p className="text-xs text-muted-foreground">{service.duration} min</p>
              </div>
              <p className="text-sm font-medium">
                {formatCurrency(service.price, currency)}
              </p>
            </div>
          ))}
        </div>

        <Separator />

        {/* Pricing Breakdown */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <p className="text-muted-foreground">Subtotal</p>
            <p className="font-medium">{formatCurrency(subtotal, currency)}</p>
          </div>

          {discountAmount > 0 && (
            <div className="flex justify-between text-sm">
              <div className="flex items-center gap-2">
                <p className="text-muted-foreground">Discount</p>
                {promoCode && (
                  <Badge variant="secondary" className="text-xs">
                    {promoCode}
                  </Badge>
                )}
              </div>
              <p className="font-medium text-green-600">
                -{formatCurrency(discountAmount, currency)}
              </p>
            </div>
          )}

          <Separator />

          <div className="flex justify-between text-base font-semibold">
            <p>Total</p>
            <p className="text-[#6B3F1D]">{formatCurrency(total, currency)}</p>
          </div>
        </div>

        {/* Note */}
        <div className="bg-muted/50 p-3 rounded-lg">
          <p className="text-xs text-muted-foreground">
            You will be charged {formatCurrency(total, currency)} at checkout.
            Cancellations made 24 hours before the appointment are eligible for a full refund.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
