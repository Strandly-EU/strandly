import React, { useState, useEffect, useMemo } from "react";
import { X, Plus, Minus, Calendar, Clock, Euro, CreditCard, Smartphone, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export interface Service {
  id: string;
  name: string;
  price: number | string; // Accept string prices like "€180"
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
  stylistId,
  availableServices = []
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedServices, setSelectedServices] = useState<Service[]>([]);
  const [promoCode, setPromoCode] = useState<string>("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [discount, setDiscount] = useState<number>(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [pricingBreakdown, setPricingBreakdown] = useState({
    subtotal: 0,
    discount: 0,
    processingFee: 0,
    total: 0
  });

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
    const initialSubtotal = selectedServices.reduce((sum, service) => {
      const price = toNumberPrice(service.price);
      return sum + price;
    }, 0);
    
    setPricingBreakdown(prev => ({
      ...prev,
      subtotal: initialSubtotal,
      total: initialSubtotal
    }));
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

  // Debug: Log the services being used
  console.log('🔍 availableServices:', availableServices);
  console.log('🔍 defaultServices:', defaultServices);
  console.log('🔍 services normalized:', normalizedServices);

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
    console.log('🔍 useMemo triggered with selectedServices:', selectedServices);
    console.log('🔍 selectedServices length:', selectedServices.length);
    
    const subtotal = selectedServices.reduce((sum, service) => {
      const price = toNumberPrice(service.price);
      console.log(`🔍 Service: ${service.name}, Price: ${price}, Running sum: ${sum + price}`);
      return sum + price;
    }, 0);

    console.log('🔍 Final subtotal calculated:', subtotal);

    const discountAmount = discount || 0;
    const selectedPayment = paymentMethods.find(pm => pm.id === selectedPaymentMethod);
    const processingFee = selectedPayment?.processingFee ? 
      (subtotal - discountAmount) * selectedPayment.processingFee : 0;
    
    const total = Math.max(0, subtotal - discountAmount + processingFee);

    console.log('🔍 Final calculation result:', { subtotal, discount: discountAmount, processingFee, total });

    return { subtotal, discount: discountAmount, processingFee, total };
  }, [selectedServices, discount, selectedPaymentMethod, paymentMethods]);

  // Time slots
  const timeSlots = {
    MORNING: ["9:00 AM", "9:15 AM", "9:30 AM", "9:45 AM", "10:00 AM", "10:15 AM", "10:30 AM", "10:45 AM", "11:00 AM", "11:15 AM", "11:30 AM", "11:45 AM"],
    AFTERNOON: ["12:00 PM", "12:15 PM", "12:30 PM", "12:45 PM", "1:00 PM", "1:15 PM", "1:30 PM", "1:45 PM", "2:00 PM", "2:15 PM", "2:30 PM", "2:45 PM"],
    EVENING: ["3:00 PM", "3:15 PM", "3:30 PM", "3:45 PM", "4:00 PM", "4:15 PM", "4:30 PM", "4:45 PM", "5:00 PM", "5:15 PM", "5:30 PM", "5:45 PM"]
  };

  // Real-time pricing calculation
  useEffect(() => {
    const calculatePricing = () => {
      const subtotal = selectedServices.reduce((sum, service) => {
        const price = toNumberPrice(service.price);
        return sum + price;
      }, 0);

      const discountAmount = discount || 0;
      const selectedPayment = paymentMethods.find(pm => pm.id === selectedPaymentMethod);
      const processingFee = selectedPayment?.processingFee ? 
        (subtotal - discountAmount) * selectedPayment.processingFee : 0;
      
      const total = Math.max(0, subtotal - discountAmount + processingFee);

      setPricingBreakdown({
        subtotal,
        discount: discountAmount,
        processingFee,
        total
      });
    };

    // Calculate immediately for better responsiveness
    calculatePricing();
  }, [selectedServices, discount, selectedPaymentMethod]);

  // Legacy calculations for backward compatibility
  const originalTotal = pricingBreakdown.subtotal;
  const total = pricingBreakdown.total;

  // Promo codes
  const validPromoCodes = {
    "WELCOME10": 10,
    "FIRST20": 20,
    "SAVE15": 15
  };

  const handleServiceToggle = (service: Service) => {
    console.log('🔄 Toggling service:', service);
    setSelectedServices(prev => {
      const isSelected = prev.some(s => s.id === service.id);
      console.log('🔄 Current selectedServices before toggle:', prev);
      const newSelection = isSelected 
        ? prev.filter(s => s.id !== service.id)
        : [...prev, service];
      console.log('🔄 New selectedServices after toggle:', newSelection);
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

  const handleConfirm = () => {
    if (!selectedTime || selectedServices.length === 0) return;
    if (!selectedPaymentMethod) {
      alert('Please select a payment method');
      return;
    }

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
      <div className="bg-warm-beige rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-cocoa-brown/20 relative">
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
            {/* Debug display - remove after fixing */}
            <div className="mb-4 p-3 bg-red-100 border border-red-400 rounded text-sm">
              <div><strong>🐛 Debug Info:</strong></div>
              <div>Selected Services Count: {selectedServices.length}</div>
              <div>Selected Services: {JSON.stringify(selectedServices.map(s => ({ id: s.id, name: s.name, price: s.price })))}</div>
              <div>Current Totals: {JSON.stringify(currentTotals)}</div>
              <div>Expected Subtotal: €325.00 (180 + 65 + 80)</div>
            </div>
            
            <div className="space-y-3">
              {normalizedServices.map((service) => {
                const isSelected = selectedServices.some(s => s.id === service.id);
                console.log(`🔍 Service: ${service.name}, ID: ${service.id}, Price: ${service.price}, IsSelected: ${isSelected}`);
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
                    {method.processingFee > 0 && (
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
              disabled={!selectedTime || selectedServices.length === 0 || !selectedPaymentMethod || isCalculating}
              className="w-full bg-cocoa-brown hover:bg-cocoa-brown/90 text-warm-beige font-body py-3 text-lg disabled:bg-cocoa-brown/50 disabled:text-cocoa-brown/50"
            >
              {isCalculating ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-warm-beige/30 border-t-warm-beige rounded-full animate-spin"></div>
                  Calculating...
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
        
        {/* Floating Total Display */}
        {selectedServices.length > 0 && (
          <div className="fixed bottom-6 right-6 z-60 bg-cocoa-brown text-warm-beige rounded-2xl shadow-2xl p-4 min-w-[200px]">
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
