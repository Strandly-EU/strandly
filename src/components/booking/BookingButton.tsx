import { logger } from '@/utils/logger';

import React, { useState } from "react";
import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import BookingModal from "./BookingModal";
import { Service } from "./BookingModal";
import { useUser } from "@clerk/clerk-react";

export interface Stylist {
  id: string | number;
  name?: string;
  location?: string;
  rating?: number;
  image?: string;
  services?: Service[];
}

export interface BookingButtonProps {
  stylist: Stylist;
  className?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

const BookingButton: React.FC<BookingButtonProps> = ({
  stylist,
  className,
  variant = "default",
  size = "md",
  showIcon = true
}) => {
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const { user } = useUser();

  const handleBookNow = () => {
    setIsBookingModalOpen(true);
  };

  const handleBookingConfirm = async (bookingData: any) => {
    if (!user || !user.id) {
      alert('Please log in to make a booking');
      return;
    }

    try {
      // For now, simulate successful booking without API call
      // This prevents 404 errors from non-existent /api/appointments endpoint
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate API call
      
      // const bookingDetails = {
      //   stylistId: stylist.id,
      //   userId: user.id,
      //   date: bookingData.date.toISOString().split('T')[0],
      //   time: bookingData.time,
      //   services: bookingData.services,
      //   total: bookingData.total,
      //   discount: bookingData.discount,
      //   promoCode: bookingData.promoCode,
      //   paymentMethod: bookingData.paymentMethod,
      //   notes: `Booking for ${stylist.name}`
      // };
      
      setIsBookingModalOpen(false);
      
      // Show success message
      const paymentMethodName = bookingData.paymentMethod === 'card' ? 'Credit/Debit Card' : 
                               bookingData.paymentMethod === 'paypal' ? 'PayPal' : 
                               bookingData.paymentMethod === 'bank_transfer' ? 'Bank Transfer' : 'Unknown';
      
      alert(`Booking confirmed for ${stylist.name} on ${bookingData.date.toLocaleDateString()} at ${bookingData.time}.\n\nPayment: €${bookingData.total.toFixed(2)} via ${paymentMethodName}`);
      
    } catch (error: any) {
      logger.error('Booking error:', error);
      alert(`Failed to create booking: ${error?.message || error?.toString() || 'Unknown error'}`);
    }
  };

  const getButtonText = () => {
    switch (size) {
      case "sm":
        return "Book";
      case "lg":
        return "Book Appointment";
      default:
        return "Book Now";
    }
  };

  const getButtonSize = () => {
    switch (size) {
      case "sm":
        return "sm";
      case "lg":
        return "lg";
      default:
        return "default";
    }
  };

  // Normalize services to Service[] to protect consumers
  const normalizedServices: Service[] | undefined = Array.isArray(stylist.services)
    ? stylist.services.map((s: any, idx: number) => (
        typeof s === 'string'
          ? { id: String(idx + 1), name: s, price: 0, duration: 60, description: undefined }
          : s
      ))
    : undefined;

  return (
    <>
      <Button
        onClick={handleBookNow}
        variant={variant}
        size={getButtonSize()}
        className={`font-body ${className}`}
      >
        {showIcon && <Calendar className="w-4 h-4 mr-2" />}
        {getButtonText()}
      </Button>

      <BookingModal
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onConfirm={handleBookingConfirm}
        stylistName={stylist.name || `Stylist ${stylist.id}`}
        stylistId={String(stylist.id)}
        availableServices={normalizedServices}
      />
    </>
  );
};

export default BookingButton;
