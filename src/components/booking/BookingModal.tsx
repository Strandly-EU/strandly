import React, { useState, useEffect } from "react";
import { X, Plus, Minus, Calendar, Clock, Euro } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface Service {
  id: string;
  name: string;
  price: number;
  duration: number; // in minutes
  description?: string;
}

export interface BookingData {
  date: Date;
  time: string;
  services: Service[];
  promoCode?: string;
  total: number;
  discount: number;
  originalTotal: number;
}

export interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (bookingData: BookingData) => void;
  stylistName: string;
  stylistId: string;
  availableServices?: Service[];
}

const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  stylistName,
  stylistId,
  availableServices = []
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [promoCode, setPromoCode] = useState<string>("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [discount, setDiscount] = useState<number>(0);

  // Sample services if none provided
  const defaultServices: Service[] = [
    {
      id: "1",
      name: "Knotless Braids (medium length)",
      price: 140,
      duration: 180,
      description: "Professional knotless braids with medium length"
    },
    {
      id: "2", 
      name: "Deep Conditioning / Protein Treatment",
      price: 45,
      duration: 60,
      description: "Intensive hair treatment for healthy hair"
    },
    {
      id: "3",
      name: "Hair Wash & Style",
      price: 35,
      duration: 45,
      description: "Complete wash and styling service"
    },
    {
      id: "4",
      name: "Haircut & Shape",
      price: 55,
      duration: 90,
      description: "Professional haircut and shaping"
    }
  ];

  const services = availableServices.length > 0 ? availableServices : defaultServices;

  // Time slots
  const timeSlots = {
    MORNING: ["9:00 AM", "9:15 AM", "9:30 AM", "9:45 AM", "10:00 AM", "10:15 AM", "10:30 AM", "10:45 AM", "11:00 AM", "11:15 AM", "11:30 AM", "11:45 AM"],
    AFTERNOON: ["12:00 PM", "12:15 PM", "12:30 PM", "12:45 PM", "1:00 PM", "1:15 PM", "1:30 PM", "1:45 PM", "2:00 PM", "2:15 PM", "2:30 PM", "2:45 PM"],
    EVENING: ["3:00 PM", "3:15 PM", "3:30 PM", "3:45 PM", "4:00 PM", "4:15 PM", "4:30 PM", "4:45 PM", "5:00 PM", "5:15 PM", "5:30 PM", "5:45 PM"]
  };

  // Calculate totals
  const originalTotal = selectedServices.reduce((sum, service) => {
    const price = typeof service.price === 'number' ? service.price : 0;
    return sum + price;
  }, 0);
  const total = Math.max(0, (originalTotal || 0) - (discount || 0));

  // Promo codes
  const validPromoCodes = {
    "WELCOME10": 10,
    "FIRST20": 20,
    "SAVE15": 15
  };

  const handleServiceToggle = (service: Service) => {
    setSelectedServices(prev => {
      const isSelected = prev.some(s => s.id === service.id);
      if (isSelected) {
        return prev.filter(s => s.id !== service.id);
      } else {
        return [...prev, service];
      }
    });
  };

  const handlePromoCodeApply = () => {
    if (promoCode && validPromoCodes[promoCode.toUpperCase()]) {
      setAppliedPromo(promoCode.toUpperCase());
      setDiscount(validPromoCodes[promoCode.toUpperCase()]);
      setPromoCode("");
    }
  };

  const handleConfirm = () => {
    if (!selectedTime || selectedServices.length === 0) return;

    const bookingData: BookingData = {
      date: selectedDate,
      time: selectedTime,
      services: selectedServices,
      promoCode: appliedPromo || undefined,
      total,
      discount,
      originalTotal
    };

    onConfirm(bookingData);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric' 
    }).toUpperCase();
  };

  const getDayOfWeek = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  };

  const getNextWeekDays = () => {
    const days = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      days.push(date);
    }
    return days;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-warm-beige/80 backdrop-blur-sm">
      <div className="bg-warm-beige rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-cocoa-brown/20">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-cocoa-brown/20 bg-warm-beige">
          <div>
            <h2 className="text-2xl font-display font-bold text-cocoa-brown">
              Book with {stylistName}
            </h2>
            <p className="text-sm text-cocoa-brown/70 font-body">
              Select your preferred date and time
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="p-2 hover:bg-cocoa-brown/10 rounded-full text-cocoa-brown hover:text-cocoa-brown"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-6 space-y-6 bg-warm-beige">
          {/* Date Selection */}
          <div>
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              {formatDate(selectedDate)}
            </h3>
            <div className="flex gap-2 mb-4">
              {getNextWeekDays().map((date, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedDate(date)}
                  className={cn(
                    "px-3 py-2 text-sm font-body rounded-lg border transition-colors",
                    selectedDate.toDateString() === date.toDateString()
                      ? "bg-cocoa-brown text-warm-beige border-cocoa-brown"
                      : "bg-warm-white text-cocoa-brown border-cocoa-brown/30 hover:border-cocoa-brown hover:bg-cocoa-brown/5"
                  )}
                >
                  <div className="text-xs">{getDayOfWeek(date)}</div>
                  <div className="font-semibold">{date.getDate()}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Time Selection */}
          <div>
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Select Time
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {Object.entries(timeSlots).map(([period, times]) => (
                <div key={period}>
                  <h4 className="text-sm font-semibold text-cocoa-brown/80 mb-2 font-body">
                    {period}
                  </h4>
                  <div className="space-y-1">
                    {times.map((time) => (
                      <button
                        key={time}
                        onClick={() => setSelectedTime(time)}
                        className={cn(
                          "w-full px-3 py-2 text-sm font-body rounded-lg border transition-colors",
                          selectedTime === time
                            ? "bg-cocoa-brown text-warm-beige border-cocoa-brown"
                            : "bg-warm-white text-cocoa-brown border-cocoa-brown/30 hover:border-cocoa-brown hover:bg-cocoa-brown/5"
                        )}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Service Selection */}
          <div>
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Select Services
            </h3>
            <div className="space-y-3">
              {services.map((service) => {
                const isSelected = selectedServices.some(s => s.id === service.id);
                return (
                  <div
                    key={service.id}
                    className={cn(
                      "p-4 rounded-lg border-2 transition-colors cursor-pointer",
                      isSelected
                        ? "border-cocoa-brown bg-cocoa-brown/10"
                        : "border-cocoa-brown/30 hover:border-cocoa-brown/60 bg-warm-white"
                    )}
                    onClick={() => handleServiceToggle(service)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-cocoa-brown font-body">
                          {service.name}
                        </h4>
                        {service.description && (
                          <p className="text-sm text-cocoa-brown/70 font-body">
                            {service.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-4 h-4 text-cocoa-brown/60" />
                          <span className="text-sm text-cocoa-brown/70 font-body">
                            {service.duration} min
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-cocoa-brown font-body">
                          €{service.price}
                        </span>
                        <div className={cn(
                          "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                          isSelected
                            ? "bg-cocoa-brown border-cocoa-brown"
                            : "border-cocoa-brown/40"
                        )}>
                          {isSelected && (
                            <div className="w-2 h-2 bg-warm-beige rounded-full" />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Promo Code */}
          <div className="border-t border-cocoa-brown/20 pt-4">
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Add Promo Code
            </h3>
            <div className="flex gap-2">
              <Input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Enter promo code"
                className="flex-1 font-body border-cocoa-brown/30 focus:border-cocoa-brown focus:ring-cocoa-brown/20"
              />
              <Button
                onClick={handlePromoCodeApply}
                disabled={!promoCode}
                className="px-6 font-body bg-cocoa-brown hover:bg-cocoa-brown/90 text-warm-beige"
              >
                Apply
              </Button>
            </div>
            {appliedPromo && (
              <div className="mt-2 flex items-center gap-2">
                <Badge variant="outline" className="font-body border-cocoa-brown text-cocoa-brown">
                  {appliedPromo} Applied
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAppliedPromo("");
                    setDiscount(0);
                  }}
                  className="text-red-600 hover:text-red-700 font-body"
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          {/* Pricing Summary */}
          <div className="border-t border-cocoa-brown/20 pt-4">
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Price Summary
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-body">
                <span className="text-cocoa-brown/70">Price</span>
                <span className="text-cocoa-brown">€{Number(originalTotal || 0).toFixed(2)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm font-body">
                  <span className="text-cocoa-brown/70">Discount</span>
                  <span className="text-green-600">-€{Number(discount || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-cocoa-brown/20 pt-2">
                <div className="flex justify-between text-lg font-bold font-body">
                  <span className="text-cocoa-brown">TOTAL</span>
                  <span className="text-cocoa-brown">€{Number(total || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Confirm Button */}
          <div className="pt-4">
            <Button
              onClick={handleConfirm}
              disabled={!selectedTime || selectedServices.length === 0}
              className="w-full bg-cocoa-brown hover:bg-cocoa-brown/90 text-warm-beige font-body py-3 text-lg disabled:bg-cocoa-brown/50 disabled:text-cocoa-brown/50"
            >
              CONFIRM
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
