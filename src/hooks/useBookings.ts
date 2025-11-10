import { logger } from '@/utils/logger';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Booking {
  id: number;
  stylist: {
    id: number;
    name: string;
    location_city?: string;
    cover_image?: string;
  };
  appointment_date: string;
  appointment_time: string;
  end_time?: string;
  services: Array<{
    id: string;
    name: string;
    price: number;
    duration: number;
    description?: string;
  }>;
  total_amount: number;
  discount_amount?: number;
  promo_code?: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment';
  notes?: string;
  payment_method?: string;
  payment_status?: 'pending' | 'paid' | 'refunded' | 'failed';
  payment_intent_id?: string;
  created_at: string;
  updated_at: string;
  google_calendar_event_id?: string;
  calendar_integration_status?: 'pending' | 'created' | 'failed';
  cancellation_reason?: string;
  // Additional fields for BookingManagement component
  client_name?: string;
  service_name?: string;
  booking_date?: string;
  booking_time?: string;
  service_duration?: number;
  duration?: number;
  service_price?: number;
  price?: number;
}

export interface CreateBookingData {
  stylistId: number;
  appointmentDate: string;
  appointmentTime: string;
  services: Array<{
    id: string;
    name: string;
    price: number;
    duration: number;
    description?: string;
  }>;
  totalAmount: number;
  discountAmount?: number;
  promoCode?: string;
  notes?: string;
  paymentMethod?: string;
}

export interface BookingResponse {
  success: boolean;
  booking?: Booking;
  bookings?: Booking[];
  pagination?: {
    limit: number;
    offset: number;
    total: number;
  };
  error?: string;
  code?: string;
}

export function useBookings() {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get user's bookings
  const fetchBookings = useCallback(async (status?: string, limit = 50, offset = 0) => {
    if (!user || !isLoaded) return;

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      const params = new URLSearchParams({
        limit: limit.toString(),
        offset: offset.toString()
      });
      
      if (status) {
        params.append('status', status);
      }

      const response = await fetch(`/api/bookings?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result: BookingResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch bookings');
      }

      setBookings(result.bookings || []);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch bookings';
      setError(errorMessage);
      logger.error('Error fetching bookings:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded]);

  // Create a new booking
  const createBooking = useCallback(async (bookingData: CreateBookingData): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(bookingData)
      });

      const result: BookingResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create booking');
      }

      if (result.booking) {
        setBookings(prev => [result.booking!, ...prev]);
      }

      return result.booking!;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create booking';
      setError(errorMessage);
      logger.error('Error creating booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded]);

  // Get a specific booking
  const getBooking = useCallback(async (bookingId: number): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      const response = await fetch(`/api/bookings/${bookingId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result: BookingResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch booking');
      }

      return result.booking!;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch booking';
      setError(errorMessage);
      logger.error('Error fetching booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded]);

  // Update booking status
  const updateBooking = useCallback(async (
    bookingId: number, 
    updates: {
      status?: 'pending' | 'confirmed' | 'cancelled' | 'completed';
      notes?: string;
      appointmentDate?: string;
      appointmentTime?: string;
    }
  ): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      const result: BookingResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update booking');
      }

      if (result.booking) {
        setBookings(prev => 
          prev.map(booking => 
            booking.id === bookingId ? result.booking! : booking
          )
        );
      }

      return result.booking!;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update booking';
      setError(errorMessage);
      logger.error('Error updating booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded]);

  // Cancel a booking
  const cancelBooking = useCallback(async (bookingId: number, reason?: string): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      const result: BookingResponse = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to cancel booking');
      }

      if (result.booking) {
        setBookings(prev => 
          prev.map(booking => 
            booking.id === bookingId ? result.booking! : booking
          )
        );
      }

      return result.booking!;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to cancel booking';
      setError(errorMessage);
      logger.error('Error cancelling booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded]);

  // Check stylist availability
  const checkAvailability = useCallback(async (stylistId: number, date: string) => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    try {
      const token = await getToken();

      const response = await fetch('/api/bookings/availability', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ stylistId, date })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to check availability');
      }

      return result;
    } catch (err) {
      logger.error('Error checking availability:', err);
      throw err;
    }
  }, [user, isLoaded]);

  // Load bookings on mount
  useEffect(() => {
    if (user && isLoaded) {
      fetchBookings().catch(logger.error);
    }
  }, [user, isLoaded, fetchBookings]);

  // Update booking status
  const updateBookingStatus = useCallback(async (bookingId: string, status: string) => {
    if (!user || !isLoaded) return;
    
    try {
      const token = await getToken();
      const response = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      // Refresh bookings
      await fetchBookings();
    } catch (err) {
      logger.error('Error updating booking status:', err);
      throw err;
    }
  }, [user, isLoaded, getToken, fetchBookings]);

  // Get booking statistics
  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter(b => b.status === 'pending').length;
    const confirmed = bookings.filter(b => b.status === 'confirmed').length;
    const cancelled = bookings.filter(b => b.status === 'cancelled').length;
    const completed = bookings.filter(b => b.status === 'completed').length;
    
    return {
      total,
      pending,
      confirmed,
      cancelled,
      completed
    };
  }, [bookings]);

  return {
    bookings,
    loading,
    error,
    fetchBookings,
    createBooking,
    getBooking,
    updateBooking,
    cancelBooking,
    checkAvailability,
    updateBookingStatus,
    stats,
  };
}

/**
 * Create booking with payment intent
 * Returns booking and payment client secret for Stripe checkout
 */
export interface BookingWithPaymentResult {
  booking: Booking;
  clientSecret: string;
  paymentIntentId: string;
}

export async function createBookingWithPayment(
  bookingData: CreateBookingData,
  user: any,
  getToken: () => Promise<string | null>
): Promise<BookingWithPaymentResult> {
  if (!user) {
    throw new Error('User not authenticated');
  }

  try {
    const token = await getToken();

    // 1. Create booking with pending_payment status
    const bookingResponse = await fetch('/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        ...bookingData,
        status: 'pending_payment',
        payment_status: 'pending',
      })
    });

    const bookingResult: BookingResponse = await bookingResponse.json();

    if (!bookingResponse.ok || !bookingResult.booking) {
      throw new Error(bookingResult.error || 'Failed to create booking');
    }

    const booking = bookingResult.booking;

    // 2. Create payment intent
    const paymentResponse = await fetch(`${API_BASE_URL}/api/payments/create-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        bookingId: booking.id,
        amount: bookingData.totalAmount,
        currency: 'eur',
        customerEmail: user.emailAddresses?.[0]?.emailAddress || user.primaryEmailAddress?.emailAddress,
        customerName: user.fullName || `${user.firstName} ${user.lastName}`,
        userId: user.id,
        savePaymentMethod: true,
        metadata: {
          bookingId: booking.id.toString(),
          userId: user.id,
          stylistId: bookingData.stylistId.toString(),
        },
        description: `Booking #${booking.id} - ${bookingData.services.map(s => s.name).join(', ')}`,
      })
    });

    const paymentResult = await paymentResponse.json();

    if (!paymentResponse.ok || !paymentResult.clientSecret) {
      // If payment intent creation fails, we might want to cancel the booking
      throw new Error(paymentResult.error || 'Failed to create payment intent');
    }

    logger.info('Created booking with payment:', {
      bookingId: booking.id,
      paymentIntentId: paymentResult.paymentIntentId,
    });

    return {
      booking,
      clientSecret: paymentResult.clientSecret,
      paymentIntentId: paymentResult.paymentIntentId,
    };
  } catch (err) {
    logger.error('Error creating booking with payment:', err);
    throw err;
  }
}