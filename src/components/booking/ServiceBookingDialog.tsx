import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Calendar as CalendarIcon,
  Clock, 
  Euro, 
  Star,
  User,
  MapPin,
  Scissors,
  CreditCard,
  Shield,
  CheckCircle,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { useAvailability } from '@/hooks/useAvailability';
import { isDateAvailable } from '@/utils/availability';

interface ServiceBookingDialogProps {
  service: {
    id: number;
    name: string;
    description: string;
    price: number;
    duration_minutes: number;
    currency: string;
    requires_confirmation: boolean;
    buffer_time_after?: number;
    service_category?: string;
    difficulty_level?: string;
    tags?: string[];
    notes?: string;
    stylist: {
      id: number;
      first_name: string;
      last_name: string;
      business_name?: string;
      headline: string;
      location_address: string;
      phone_number?: string;
      ratings: number;
      total_reviews: number;
      is_verified: boolean;
      years_experience?: number;
    };
  };
  isOpen: boolean;
  onClose: () => void;
  onBook: (bookingData: any) => void;
}

export const ServiceBookingDialog: React.FC<ServiceBookingDialogProps> = ({
  service,
  isOpen,
  onClose,
  onBook
}) => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [step, setStep] = useState<'details' | 'datetime' | 'contact' | 'payment' | 'confirmation'>('details');

  // Use availability hook to fetch and generate time slots
  const { timeSlots: availableTimeSlots, loading: loadingAvailability, error: availabilityError, stylistData } = useAvailability({
    stylistId: service.stylist.id,
    date: selectedDate || new Date(),
    serviceDuration: service.duration_minutes || 60,
    slotDuration: 30
  });

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins}m`;
  };

  const formatPrice = (price: number | string | null | undefined, currency: string) => {
    let numericPrice: number;
    if (price === null || price === undefined) {
      numericPrice = 0;
    } else if (typeof price === 'string') {
      numericPrice = parseFloat(price);
    } else {
      numericPrice = price;
    }
    const validPrice = isNaN(numericPrice) ? 0 : numericPrice;
    
    // Convert currency code to symbol
    const currencySymbol = currency === 'EUR' ? '€' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : currency;
    
    return `${currencySymbol}${validPrice.toFixed(2)}`;
  };

  const getTotalPrice = () => {
    let total = service.price;
    // Add any additional fees, taxes, etc.
    return total;
  };

  // Get all time slots from the hook
  const getAllTimeSlots = () => {
    if (!selectedDate) return [];
    return availableTimeSlots;
  };

  const handleNext = () => {
    switch (step) {
      case 'details':
        setStep('datetime');
        break;
      case 'datetime':
        setStep('contact');
        break;
      case 'contact':
        setStep('payment');
        break;
      case 'payment':
        setStep('confirmation');
        break;
    }
  };

  const handleBack = () => {
    switch (step) {
      case 'datetime':
        setStep('details');
        break;
      case 'contact':
        setStep('datetime');
        break;
      case 'payment':
        setStep('contact');
        break;
      case 'confirmation':
        setStep('payment');
        break;
    }
  };

  const handleSubmitBooking = () => {
    const bookingData = {
      serviceId: service.id,
      stylistId: service.stylist.id,
      date: selectedDate,
      time: selectedTime,
      clientName,
      clientEmail,
      clientPhone,
      specialRequests,
      paymentMethod,
      totalPrice: getTotalPrice(),
      status: service.requires_confirmation ? 'pending_confirmation' : 'confirmed'
    };
    
    onBook(bookingData);
  };

  const isStepValid = () => {
    switch (step) {
      case 'details':
        return true; // Always valid, just showing service details
      case 'datetime':
        return selectedDate && selectedTime;
      case 'contact':
        return clientName && clientEmail && clientPhone;
      case 'payment':
        return paymentMethod;
      case 'confirmation':
        return true;
      default:
        return false;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5" />
            Book Service: {service.name}
          </DialogTitle>
          <DialogDescription>
            Complete your booking for {service.stylist.first_name} {service.stylist.last_name}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-6">
          {/* Service Details Sidebar */}
          <div className="w-1/3 space-y-4">
            <Card className="bg-muted/50">
              <CardContent className="p-4">
                <h3 className="font-semibold text-foreground mb-3">Service Details</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Euro className="w-4 h-4 text-strandly-brown" />
                    <span className="text-lg font-bold text-foreground">
                      {formatPrice(service.price, service.currency)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-strandly-brown" />
                    <span className="text-sm text-foreground">
                      {formatDuration(service.duration_minutes)}
                    </span>
                  </div>
                  
                  {service.service_category && (
                    <div className="flex items-center gap-2">
                      <Scissors className="w-4 h-4 text-strandly-brown" />
                      <Badge variant="outline">{service.service_category}</Badge>
                    </div>
                  )}
                  
                  {service.difficulty_level && (
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-strandly-brown" />
                      <Badge variant="outline">{service.difficulty_level}</Badge>
                    </div>
                  )}
                </div>
                
                <div className="mt-4 pt-4 border-t">
                  <h4 className="text-sm font-medium text-foreground mb-2">Stylist</h4>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-strandly-brown" />
                      <span className="text-sm">
                        {service.stylist.first_name} {service.stylist.last_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-strandly-brown" />
                      <span className="text-sm">{service.stylist.location_address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 text-strandly-brown" />
                      <span className="text-sm">
                        {service.stylist.ratings.toFixed(1)} ({service.stylist.total_reviews} reviews)
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Booking Form */}
          <div className="flex-1 space-y-6">
            {/* Step 1: Service Details */}
            {step === 'details' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Service Information</h3>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-foreground mb-2">Description</h4>
                    <p className="text-muted-foreground">{service.description}</p>
                  </div>
                  
                  {service.notes && (
                    <div>
                      <h4 className="font-medium text-foreground mb-2">Special Notes</h4>
                      <p className="text-muted-foreground">{service.notes}</p>
                    </div>
                  )}
                  
                  {service.tags && service.tags.length > 0 && (
                    <div>
                      <h4 className="font-medium text-foreground mb-2">Tags</h4>
                      <div className="flex flex-wrap gap-2">
                        {service.tags.map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {service.requires_confirmation && (
                    <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
                      <div className="flex items-center gap-2 text-amber-800">
                        <Shield className="w-4 h-4" />
                        <span className="text-sm font-medium">Confirmation Required</span>
                      </div>
                      <p className="text-sm text-amber-700 mt-1">
                        This service requires confirmation from the stylist before your booking is confirmed.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 2: Date & Time */}
            {step === 'datetime' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Select Date & Time</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <Label className="text-sm font-medium">Select Date</Label>
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={setSelectedDate}
                      disabled={(date) => {
                        if (date < new Date(new Date().setHours(0, 0, 0, 0))) return true;
                        if (stylistData && !isDateAvailable(date, stylistData.availability)) return true;
                        return false;
                      }}
                      className="rounded-md border"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Select Time</Label>
                    {loadingAvailability ? (
                      <div className="flex items-center justify-center py-4 border rounded-md">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span className="text-sm">Loading availability...</span>
                      </div>
                    ) : availabilityError ? (
                      <div className="p-4 border rounded-md bg-destructive/10 text-destructive text-sm">
                        Error loading availability: {availabilityError}
                      </div>
                    ) : getAllTimeSlots().length === 0 ? (
                      <div className="p-4 border rounded-md bg-muted text-muted-foreground text-sm">
                        {selectedDate ? 'No available time slots for this date' : 'Please select a date first'}
                      </div>
                    ) : (
                      <Select value={selectedTime} onValueChange={setSelectedTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose time slot" />
                        </SelectTrigger>
                        <SelectContent className="max-h-[300px]">
                          {getAllTimeSlots().map(slot => (
                            <SelectItem 
                              key={slot.time} 
                              value={slot.time}
                              disabled={!slot.available}
                              className={!slot.available ? "bg-red-500/10 text-red-500 border border-red-500/50 my-1 opacity-60" : ""}
                            >
                              <div className="flex items-center justify-between w-full min-w-[150px]">
                                <span>{slot.time}</span>
                                {!slot.available && (
                                  <span className="text-xs ml-2 italic text-red-500/70">
                                    {slot.occupiedUntil ? `Booked till ${slot.occupiedUntil}` : 'Booked'}
                                  </span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Contact Information */}
            {step === 'contact' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Contact Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="clientName">Full Name *</Label>
                    <Input
                      id="clientName"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="clientEmail">Email Address *</Label>
                    <Input
                      id="clientEmail"
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="Enter your email"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="clientPhone">Phone Number *</Label>
                  <Input
                    id="clientPhone"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Enter your phone number"
                  />
                </div>
                <div>
                  <Label htmlFor="specialRequests">Special Requests</Label>
                  <Textarea
                    id="specialRequests"
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Any special requests or notes for the stylist"
                    rows={3}
                  />
                </div>
              </div>
            )}

            {/* Step 4: Payment */}
            {step === 'payment' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground">Payment Method</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card 
                      className={`cursor-pointer transition-all ${
                        paymentMethod === 'card' ? 'border-strandly-brown bg-strandly-brown/5' : 'border-gray-200'
                      }`}
                      onClick={() => setPaymentMethod('card')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <CreditCard className="w-6 h-6 text-strandly-brown" />
                          <div>
                            <h4 className="font-medium">Credit/Debit Card</h4>
                            <p className="text-sm text-muted-foreground">Pay securely with your card</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card 
                      className={`cursor-pointer transition-all ${
                        paymentMethod === 'paypal' ? 'border-strandly-brown bg-strandly-brown/5' : 'border-gray-200'
                      }`}
                      onClick={() => setPaymentMethod('paypal')}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                            <span className="text-white text-xs font-bold">P</span>
                          </div>
                          <div>
                            <h4 className="font-medium">PayPal</h4>
                            <p className="text-sm text-muted-foreground">Pay with your PayPal account</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  
                  <div className="bg-muted/50 p-4 rounded-md">
                    <h4 className="font-medium text-foreground mb-2">Booking Summary</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Service: {service.name}</span>
                        <span>{formatPrice(service.price, service.currency)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Duration: {formatDuration(service.duration_minutes)}</span>
                        <span>-</span>
                      </div>
                      <div className="flex justify-between font-medium text-foreground border-t pt-2">
                        <span>Total</span>
                        <span>{formatPrice(getTotalPrice(), service.currency)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 5: Confirmation */}
            {step === 'confirmation' && (
              <div className="space-y-4">
                <div className="text-center">
                  <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Confirm Your Booking</h3>
                  <p className="text-muted-foreground">
                    Please review your booking details before confirming
                  </p>
                </div>
                
                <div className="bg-muted/50 p-4 rounded-md space-y-3">
                  <div className="flex justify-between">
                    <span className="font-medium">Service:</span>
                    <span>{service.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Stylist:</span>
                    <span>{service.stylist.first_name} {service.stylist.last_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Date:</span>
                    <span>{selectedDate ? format(selectedDate, 'PPP') : 'Not selected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Time:</span>
                    <span>{selectedTime || 'Not selected'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Duration:</span>
                    <span>{formatDuration(service.duration_minutes)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-medium">Total:</span>
                    <span className="font-bold">{formatPrice(getTotalPrice(), service.currency)}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-4 border-t">
              <Button
                variant="outline"
                onClick={step === 'details' ? onClose : handleBack}
              >
                {step === 'details' ? 'Cancel' : 'Back'}
              </Button>
              
              {step === 'confirmation' ? (
                <Button
                  onClick={handleSubmitBooking}
                  className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                >
                  Confirm Booking
                </Button>
              ) : (
                <Button
                  onClick={handleNext}
                  disabled={!isStepValid()}
                  className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                >
                  Next
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};


