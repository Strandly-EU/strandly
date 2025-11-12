import { logger } from '@/utils/logger';

import React, { useState, useEffect, useMemo } from "react";
import { X, Clock, Euro, CreditCard, Smartphone, Shield, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToastSimple } from "@/hooks/use-toast-simple";
import { googleCalendarService } from "@/lib/google-calendar";
import { useUser, useAuth } from "@clerk/clerk-react";
import { simpleDirectusApi } from "@/lib/simple-directus-api";
import { generateTimeSlots, parseAvailability, getDefaultAvailability, StylistAvailability } from "@/lib/availability-utils";

export interface Service {
  id: string;
  name: string;
  price: number | string; // Accept string prices like "€180"
  duration: number; // in minutes
  description?: string;
  price_is_from?: boolean;
  requires_confirmation?: boolean;
  buffer_time_after?: number;
  duration_minutes?: number;
}

export interface BookingData {
  date: Date;
  time: string;
  services: Service[];
  promoCode?: string;
  total: number;
  discount: number;
  originalTotal: number;
  paymentMethod?: string;
  paymentIntentId?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  processingFee?: number;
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
  stylistId: _stylistId,
  availableServices = []
}) => {
  const toastNotifications = useToastSimple();
  const { user } = useUser();
  const { getToken } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [showMonthPicker, setShowMonthPicker] = useState<boolean>(false);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<Array<{time: string, available: boolean}>>([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [stylistAvailability, setStylistAvailability] = useState<StylistAvailability | null>(null);

  // Reset selected time when date changes
  useEffect(() => {
    setSelectedTime("");
  }, [selectedDate]);

  // Fetch stylist data and availability when modal opens
  useEffect(() => {
    if (isOpen && _stylistId) {
      fetchStylistAvailability();
    }
  }, [isOpen, _stylistId]);

  // Update time slots when date or availability changes
  useEffect(() => {
    if (stylistAvailability && selectedDate) {
      updateTimeSlots();
    }
  }, [selectedDate, stylistAvailability]);

  const fetchStylistAvailability = async () => {
    if (!_stylistId) {
      logger.error('❌ No stylist ID provided');
      setAvailabilityError('No stylist ID provided');
      return;
    }

    setLoadingAvailability(true);
    setAvailabilityError(null);

    try {
      logger.debug('🔍 Fetching stylist availability for ID:', _stylistId);
      
      // Fetch stylist data from Directus
      const stylistData = await simpleDirectusApi.getStylistById(String(_stylistId));
      
      if (!stylistData) {
        logger.error('❌ Stylist not found:', _stylistId);
        setAvailabilityError(`Stylist not found. Please check if the stylist ID (${_stylistId}) is correct.`);
        setAvailableTimeSlots([]);
        return;
      }

      logger.debug('✅ Stylist found:', {
        id: stylistData.stylist.id,
        name: stylistData.stylist.business_name || `${stylistData.profile.first_name} ${stylistData.profile.last_name}`,
        availability: stylistData.stylist.availability
      });

      // Parse availability data
      const availability = parseAvailability(stylistData.stylist.availability);
      
      if (!availability) {
        logger.warn('⚠️ No availability data found, using default availability');
        const defaultAvailability = getDefaultAvailability();
        setStylistAvailability(defaultAvailability);
      } else {
        setStylistAvailability(availability);
      }

    } catch (error: any) {
      logger.error('❌ Error fetching stylist availability:', error);
      setAvailabilityError(error?.message || 'Failed to load availability. Please try again.');
      setAvailableTimeSlots([]);
    } finally {
      setLoadingAvailability(false);
    }
  };

  const updateTimeSlots = () => {
    if (!stylistAvailability || !selectedDate) {
      return;
    }

    try {
      // Generate time slots based on availability
      const slots = generateTimeSlots(selectedDate, stylistAvailability, 30, []);
      setAvailableTimeSlots(slots);
      setAvailabilityError(null);
      
      logger.debug('✅ Updated time slots:', {
        date: selectedDate.toISOString(),
        slots: slots.length,
        available: slots.filter(s => s.available).length
      });
    } catch (error: any) {
      logger.error('❌ Error generating time slots:', error);
      setAvailabilityError('Failed to generate time slots');
      setAvailableTimeSlots([]);
    }
  };
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [promoCode, setPromoCode] = useState<string>("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [discount, setDiscount] = useState<number>(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
  const [isCalculating] = useState<boolean>(false);
  const [isCreatingCalendarEvent, setIsCreatingCalendarEvent] = useState<boolean>(false);
  // const [calendarEventCreated, setCalendarEventCreated] = useState<boolean>(false);
  const [bookingConfirmed, setBookingConfirmed] = useState<boolean>(false);

  // Utility: Coerce any price input (number | string like "€180" or "180.00") to a number
  const toNumberPrice = (value: unknown): number => {
    if (typeof value === 'number' && isFinite(value)) return value;
    if (value == null) return 0;
    const cleaned = String(value).replace(/[^0-9.,]/g, '').replace(/,/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Initial calculation on mount
  useEffect(() => {
    // Initial calculation handled by currentTotals useMemo
  }, []); // Run once on mount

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

  // Normalize incoming services to ensure they are render-safe and numeric
  const normalizedServices: Service[] = services.map((s: any, index: number) => {
    if (typeof s === 'string') {
      return {
        id: `str-${index}-${s}`,
        name: s,
        price: 0,
        duration: 60,
        description: undefined
      };
    }
    return {
      id: String(s.id ?? index),
      name: String(s.name ?? 'Service'),
      price: toNumberPrice(s.price),
      duration: Number(s.duration ?? s.duration_minutes ?? 60),
      description: s.description
    };
  });

  // (debug logs removed)

  // Payment methods
  const paymentMethods: PaymentMethod[] = [
    {
      id: "card",
      name: "Credit/Debit Card",
      icon: <CreditCard className="w-5 h-5" />,
      description: "Visa, Mastercard, American Express",
      processingFee: 0.029 // 2.9% processing fee
    },
    {
      id: "paypal",
      name: "PayPal",
      icon: <Smartphone className="w-5 h-5" />,
      description: "Pay with your PayPal account",
      processingFee: 0.034 // 3.4% processing fee
    },
    {
      id: "bank_transfer",
      name: "Bank Transfer",
      icon: <Shield className="w-5 h-5" />,
      description: "Direct bank transfer",
      processingFee: 0 // No processing fee
    }
  ];


  // Calculate totals using useMemo for better performance and reliability
  const currentTotals = useMemo(() => {
    
    const subtotal = selectedServices.reduce((sum, service) => {
      const price = toNumberPrice(service.price);
      return sum + price;
    }, 0);

    const discountAmount = discount || 0;
    const selectedPayment = paymentMethods.find(pm => pm.id === selectedPaymentMethod);
    const processingFee = selectedPayment?.processingFee ? 
      (subtotal - discountAmount) * selectedPayment.processingFee : 0;
    
    const total = Math.max(0, subtotal - discountAmount + processingFee);

    return { subtotal, discount: discountAmount, processingFee, total };
  }, [selectedServices, discount, selectedPaymentMethod, paymentMethods]);


  // Real-time pricing calculation handled by currentTotals useMemo

  // Legacy calculations for backward compatibility
  // const originalTotal = pricingBreakdown.subtotal;
  // const total = pricingBreakdown.total;

  // Promo codes
  const validPromoCodes: Record<string, number> = {
    "WELCOME10": 10,
    "FIRST20": 20,
    "SAVE15": 15
  };

  const handleServiceToggle = (service: Service) => {
    setSelectedServices(prev => {
      const isSelected = prev.some(s => s.id === service.id);
      const newSelection = isSelected 
        ? prev.filter(s => s.id !== service.id)
        : [...prev, service];
      return newSelection;
    });
  };

  const handlePromoCodeApply = () => {
    if (promoCode && validPromoCodes[promoCode.toUpperCase()]) {
      setAppliedPromo(promoCode.toUpperCase());
      setDiscount(validPromoCodes[promoCode.toUpperCase()]);
      setPromoCode("");
    }
  };

  const handleConfirm = async () => {
    // Validate required fields
    if (!selectedTime) {
      toastNotifications.showValidationError("Time", "Please select a time slot for your appointment.");
      return;
    }
    
    if (selectedServices.length === 0) {
      toastNotifications.showValidationError("Services", "Please select at least one service.");
      return;
    }
    
    if (!selectedPaymentMethod) {
      toastNotifications.showValidationError("Payment Method", "Please select a payment method.");
      return;
    }

    try {
      const bookingData: BookingData = {
        date: selectedDate,
        time: selectedTime,
        services: selectedServices,
        promoCode: appliedPromo || undefined,
        total: currentTotals.total,
        discount: currentTotals.discount,
        originalTotal: currentTotals.subtotal,
        paymentMethod: selectedPaymentMethod
      };

      // Try to create calendar event (optional feature)
      setIsCreatingCalendarEvent(true);
      // let calendarEventCreated = false;
      
      try {
        // Check if Google API is available
        if (typeof window !== 'undefined' && window.gapi) {
          // Initialize Google Calendar service
          const initialized = await googleCalendarService.initialize();
          if (initialized) {
            // Create calendar event
            // const calendarBookingData: CalendarBookingData = {
            //   date: selectedDate,
            //   time: selectedTime,
            //   services: selectedServices,
            //   total: currentTotals.total,
            //   stylistName: stylistName,
            //   customerEmail: undefined, // Could be added from user profile
            //   customerName: undefined  // Could be added from user profile
            // };

            // const eventId = await googleCalendarService.createEvent(calendarBookingData);
            // calendarEventCreated = !!eventId;
          }
        }
      } catch (error) {
        
        // Silently fail - this is an optional feature
      } finally {
        setIsCreatingCalendarEvent(false);
      }

      // Always confirm booking regardless of calendar status
      setBookingConfirmed(true);
      // setCalendarEventCreated(calendarEventCreated);
      
      // Show success message (calendar integration is silent/optional)
      toastNotifications.showBookingSuccess(`Your appointment with ${stylistName} has been confirmed!`);

      onConfirm(bookingData);
    } catch (error) {
      toastNotifications.showBookingError("Failed to confirm your appointment. Please try again.");
    }
  };

  const formatDate = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    if (date.toDateString() === today.toDateString()) {
      return "TODAY";
    } else {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric' 
    }).toUpperCase();
    }
  };

  const getDayOfWeek = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  };

  // Generate calendar days for the current month
  const getCalendarDays = (month: Date) => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    
    // Get first day of month and last day of month
    const firstDay = new Date(year, monthIndex, 1);
    const lastDay = new Date(year, monthIndex + 1, 0);
    
    // Get first day of week (0 = Sunday, 1 = Monday, etc.)
    const firstDayOfWeek = firstDay.getDay();
    
    // Get last day of previous month for padding
    const prevMonth = new Date(year, monthIndex - 1, 0);
    const daysInPrevMonth = prevMonth.getDate();
    
    const days = [];
    
    // Add padding days from previous month
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const date = new Date(year, monthIndex - 1, daysInPrevMonth - i);
      days.push({ date, isCurrentMonth: false, isPast: true });
    }
    
    // Add days of current month
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, monthIndex, day);
    const today = new Date();
      const isPast = date < today && date.toDateString() !== today.toDateString();
      days.push({ date, isCurrentMonth: true, isPast });
    }
    
    // Add padding days from next month
    const remainingDays = 42 - days.length; // 6 weeks * 7 days
    for (let day = 1; day <= remainingDays; day++) {
      const date = new Date(year, monthIndex + 1, day);
      days.push({ date, isCurrentMonth: false, isPast: false });
    }
    
    return days;
  };

  // Navigate months
  const navigateMonth = (direction: 'prev' | 'next') => {
    const newMonth = new Date(currentMonth);
    if (direction === 'prev') {
      newMonth.setMonth(currentMonth.getMonth() - 1);
    } else {
      newMonth.setMonth(currentMonth.getMonth() + 1);
    }
    setCurrentMonth(newMonth);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-warm-beige/80 backdrop-blur-sm">
      <div className="bg-warm-beige rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-cocoa-brown/20 relative">
        {/* Booking Confirmation Banner */}
        {bookingConfirmed && (
          <div className="bg-green-100 border-l-4 border-green-500 p-4 mb-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-800">
                  Booking Confirmed! Your appointment with {stylistName} has been confirmed.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-cocoa-brown/20 bg-warm-beige">
          <div className="flex-1">
            <h2 className="text-2xl font-display font-bold text-cocoa-brown">
              Book with {stylistName}
            </h2>
            <p className="text-sm text-cocoa-brown/70 font-body">
              Select your preferred date and time
            </p>
          </div>
          
          {/* Live Total Display */}
          {selectedServices.length > 0 && (
            <div className="flex items-center gap-3 mr-4">
              <div className="text-right">
                <div className="text-sm text-cocoa-brown/70 font-body">Total</div>
                <div className="text-2xl font-bold text-cocoa-brown font-display">
                  €{Number(currentTotals.total || 0).toFixed(2)}
                </div>
                {isCalculating && (
                  <div className="w-4 h-4 border-2 border-cocoa-brown/30 border-t-cocoa-brown rounded-full animate-spin mt-1"></div>
                )}
              </div>
            </div>
          )}
          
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
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-cocoa-brown">
              {formatDate(selectedDate)}
            </h3>
              <button
                onClick={() => setShowMonthPicker(!showMonthPicker)}
                className="px-4 py-2 text-sm font-body bg-cocoa-brown/10 text-cocoa-brown rounded-lg border border-cocoa-brown/30 hover:bg-cocoa-brown/20 transition-colors"
              >
                {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </button>
            </div>
            
            {showMonthPicker && (
              <div className="mb-4 p-4 bg-warm-white rounded-lg border border-cocoa-brown/20">
                <div className="flex items-center justify-between mb-4">
                  <button
                    onClick={() => navigateMonth('prev')}
                    className="p-2 hover:bg-cocoa-brown/10 rounded-lg transition-colors"
                  >
                    ←
                  </button>
                  <h4 className="text-lg font-display font-semibold text-cocoa-brown">
                    {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </h4>
                  <button
                    onClick={() => navigateMonth('next')}
                    className="p-2 hover:bg-cocoa-brown/10 rounded-lg transition-colors"
                  >
                    →
                  </button>
                </div>
                
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center text-sm font-semibold text-cocoa-brown/70 font-body py-2">
                      {day}
                    </div>
                  ))}
                </div>
                
                <div className="grid grid-cols-7 gap-1">
                  {getCalendarDays(currentMonth).map(({ date, isCurrentMonth, isPast }, index) => {
                    const isToday = date.toDateString() === new Date().toDateString();
                    const isSelected = selectedDate.toDateString() === date.toDateString();
                    
                    return (
                      <button
                        key={index}
                        onClick={() => {
                          if (!isPast && isCurrentMonth) {
                            setSelectedDate(date);
                            setShowMonthPicker(false);
                          }
                        }}
                        disabled={isPast || !isCurrentMonth}
                        className={cn(
                          "h-10 w-10 text-sm font-body rounded-lg transition-colors flex items-center justify-center",
                          isPast || !isCurrentMonth
                            ? "text-gray-400 cursor-not-allowed"
                            : isSelected
                            ? "bg-cocoa-brown text-warm-beige"
                            : isToday
                            ? "bg-cocoa-brown/20 text-cocoa-brown border-2 border-cocoa-brown"
                            : "hover:bg-cocoa-brown/10 text-cocoa-brown"
                        )}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            
            {!showMonthPicker && (
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-cocoa-brown/30 scrollbar-track-transparent">
                {getCalendarDays(currentMonth)
                  .filter(({ isCurrentMonth, isPast }) => isCurrentMonth && !isPast)
                  .slice(0, 7) // Show next 7 available days
                  .map(({ date }, index) => {
                    const isToday = date.toDateString() === new Date().toDateString();
                    const isTomorrow = date.toDateString() === new Date(Date.now() + 24 * 60 * 60 * 1000).toDateString();
                    
                    return (
                <button
                  key={index}
                  onClick={() => setSelectedDate(date)}
                  className={cn(
                          "px-3 py-2 text-sm font-body rounded-lg border transition-colors flex-shrink-0 min-w-[60px]",
                    selectedDate.toDateString() === date.toDateString()
                      ? "bg-cocoa-brown text-warm-beige border-cocoa-brown"
                      : "bg-warm-white text-cocoa-brown border-cocoa-brown/30 hover:border-cocoa-brown hover:bg-cocoa-brown/5"
                  )}
                >
                  <div className="text-xs">{getDayOfWeek(date)}</div>
                  <div className="font-semibold">{date.getDate()}</div>
                        {isToday && (
                          <div className="text-xs text-cocoa-brown/70 font-body">TODAY</div>
                        )}
                        {isTomorrow && (
                          <div className="text-xs text-cocoa-brown/70 font-body">TOMORROW</div>
                        )}
                </button>
                    );
                  })}
            </div>
            )}
          </div>

          {/* Time Selection */}
          <div>
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Select Time
            </h3>
            <div className="space-y-4">
              {loadingAvailability ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-cocoa-brown mr-2" />
                  <span className="text-cocoa-brown">Loading availability...</span>
                </div>
              ) : availabilityError ? (
                <div className="text-center py-8">
                  <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
                  <p className="text-red-600 font-medium mb-1">Error loading availability</p>
                  <p className="text-sm text-cocoa-brown/70">{availabilityError}</p>
                  <Button
                    onClick={fetchStylistAvailability}
                    variant="outline"
                    className="mt-4"
                    size="sm"
                  >
                    Retry
                  </Button>
                </div>
              ) : availableTimeSlots.length > 0 ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-cocoa-brown/30 scrollbar-track-transparent">
                  {availableTimeSlots.map((slot) => (
                    <button
                      key={slot.time}
                      onClick={() => slot.available && setSelectedTime(slot.time)}
                      disabled={!slot.available}
                      className={cn(
                        "w-full px-3 py-2 text-sm font-body rounded-lg border transition-colors",
                        !slot.available 
                          ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                          : selectedTime === slot.time
                            ? "bg-cocoa-brown text-warm-beige border-cocoa-brown"
                            : "bg-warm-white text-cocoa-brown border-cocoa-brown/30 hover:border-cocoa-brown hover:bg-cocoa-brown/5"
                      )}
                    >
                      {slot.time}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Clock className="h-8 w-8 text-cocoa-brown/30 mx-auto mb-2" />
                    <p className="text-cocoa-brown/70">No available time slots for this date</p>
                    <p className="text-sm text-cocoa-brown/50">Please select a different date</p>
                  </div>
                )}
            </div>
          </div>

          {/* Service Selection */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-cocoa-brown">
                Select Services
              </h3>
              {selectedServices.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1 bg-cocoa-brown/10 rounded-full">
                  <Euro className="w-4 h-4 text-cocoa-brown" />
                  <span className="text-sm font-semibold text-cocoa-brown font-body">
                    €{Number(currentTotals.subtotal || 0).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
            <div className="space-y-3">
              {normalizedServices.map((service) => {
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
                        <div className="text-right">
                          <span className="text-lg font-bold text-cocoa-brown font-body">
                            €{toNumberPrice(service.price)}
                          </span>
                          {isSelected && (
                            <div className="text-xs text-cocoa-brown/60 font-body">
                              Selected
                            </div>
                          )}
                        </div>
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

          {/* Selected Services Summary */}
          {selectedServices.length > 0 && (
            <div className="bg-cocoa-brown/5 rounded-lg p-4 border border-cocoa-brown/20">
              <h4 className="text-sm font-semibold text-cocoa-brown font-body mb-3">
                Selected Services ({selectedServices.length})
              </h4>
              <div className="space-y-2">
                {selectedServices.map((service) => (
                  <div key={service.id} className="flex items-center justify-between text-sm">
                    <span className="text-cocoa-brown font-body">{service.name}</span>
                    <span className="font-semibold text-cocoa-brown font-body">€{toNumberPrice(service.price)}</span>
                  </div>
                ))}
                <div className="border-t border-cocoa-brown/20 pt-2 mt-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-cocoa-brown font-body">Subtotal</span>
                    <span className="font-bold text-cocoa-brown font-display">
                      €{Number(currentTotals.subtotal || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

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

          {/* Payment Method Selection */}
          <div className="border-t border-cocoa-brown/20 pt-4">
            <h3 className="text-lg font-display font-semibold text-cocoa-brown mb-4">
              Payment Method
            </h3>
            <div className="space-y-3">
              {paymentMethods.map((method) => (
                <div
                  key={method.id}
                  className={cn(
                    "p-4 rounded-lg border-2 transition-colors cursor-pointer",
                    selectedPaymentMethod === method.id
                      ? "border-cocoa-brown bg-cocoa-brown/10"
                      : "border-cocoa-brown/30 hover:border-cocoa-brown/60 bg-warm-white"
                  )}
                  onClick={() => setSelectedPaymentMethod(method.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                        selectedPaymentMethod === method.id
                          ? "bg-cocoa-brown border-cocoa-brown"
                          : "border-cocoa-brown/40"
                      )}>
                        {selectedPaymentMethod === method.id && (
                          <div className="w-2 h-2 bg-warm-beige rounded-full" />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {method.icon}
                        <div>
                          <h4 className="font-semibold text-cocoa-brown font-body">
                            {method.name}
                          </h4>
                          <p className="text-sm text-cocoa-brown/70 font-body">
                            {method.description}
                          </p>
                        </div>
                      </div>
                    </div>
                    {method.processingFee && method.processingFee > 0 && (
                      <div className="text-right">
                        <span className="text-sm text-cocoa-brown/70 font-body">
                          +{(method.processingFee * 100).toFixed(1)}% fee
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Summary */}
          <div className="border-t border-cocoa-brown/20 pt-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-display font-semibold text-cocoa-brown">
                Price Summary
              </h3>
              {isCalculating && (
                <div className="flex items-center gap-2 text-sm text-cocoa-brown/70">
                  <div className="w-4 h-4 border-2 border-cocoa-brown/30 border-t-cocoa-brown rounded-full animate-spin"></div>
                  Calculating...
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-body">
                <span className="text-cocoa-brown/70">Subtotal</span>
                <span className="text-cocoa-brown">€{Number(currentTotals.subtotal || 0).toFixed(2)}</span>
              </div>
              {currentTotals.discount > 0 && (
                <div className="flex justify-between text-sm font-body">
                  <span className="text-cocoa-brown/70">Discount ({appliedPromo})</span>
                  <span className="text-green-600">-€{Number(currentTotals.discount || 0).toFixed(2)}</span>
                </div>
              )}
              {currentTotals.processingFee > 0 && (
                <div className="flex justify-between text-sm font-body">
                  <span className="text-cocoa-brown/70">Processing Fee</span>
                  <span className="text-cocoa-brown/70">€{Number(currentTotals.processingFee || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-cocoa-brown/20 pt-2">
                <div className="flex justify-between text-lg font-bold font-body">
                  <span className="text-cocoa-brown">TOTAL TO PAY</span>
                  <span className="text-cocoa-brown">€{Number(currentTotals.total || 0).toFixed(2)}</span>
                </div>
              </div>
              {selectedServices.length > 0 && (
                <div className="text-xs text-cocoa-brown/60 font-body mt-2">
                  * Total includes all selected services and applicable fees
                </div>
              )}
            </div>
          </div>

          {/* Payment Button */}
          <div className="pt-4">
            <Button
              onClick={handleConfirm}
              disabled={!selectedTime || selectedServices.length === 0 || !selectedPaymentMethod || isCalculating || isCreatingCalendarEvent}
              className="w-full bg-cocoa-brown hover:bg-cocoa-brown/90 text-warm-beige font-body py-3 text-lg disabled:bg-cocoa-brown/50 disabled:text-cocoa-brown/50"
            >
              {isCalculating ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-warm-beige/30 border-t-warm-beige rounded-full animate-spin"></div>
                  Calculating...
                </div>
              ) : isCreatingCalendarEvent ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-warm-beige/30 border-t-warm-beige rounded-full animate-spin"></div>
                  Creating Calendar Event...
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <Euro className="w-5 h-5" />
                  PAY €{Number(currentTotals.total || 0).toFixed(2)}
                </div>
              )}
            </Button>
            {selectedServices.length > 0 && currentTotals.total > 0 && (
              <div className="text-center mt-2">
                <p className="text-xs text-cocoa-brown/60 font-body">
                  Secure payment • Protected by SSL encryption
                </p>
              </div>
            )}
          </div>
        </div>
        
        {/* Floating Total Display - Moved to top to avoid overlay issues */}
        {selectedServices.length > 0 && (
          <div className="fixed top-6 right-6 z-60 bg-cocoa-brown text-warm-beige rounded-2xl shadow-2xl p-4 min-w-[200px]">
            <div className="text-center">
              <div className="text-sm font-body opacity-90">Total to Pay</div>
              <div className="text-2xl font-bold font-display">
                €{Number(currentTotals.total || 0).toFixed(2)}
              </div>
              {isCalculating && (
                <div className="flex items-center justify-center gap-2 mt-2">
                  <div className="w-3 h-3 border-2 border-warm-beige/30 border-t-warm-beige rounded-full animate-spin"></div>
                  <span className="text-xs font-body">Calculating...</span>
                </div>
              )}
              {selectedServices.length > 0 && (
                <div className="text-xs font-body opacity-75 mt-1">
                  {selectedServices.length} service{selectedServices.length > 1 ? 's' : ''} selected
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingModal;
