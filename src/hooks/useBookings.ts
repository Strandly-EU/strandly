import { logger } from '@/utils/logger';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useUser, useAuth } from '@clerk/clerk-react';
import { createBookingDirectus, type Booking } from '@/lib/booking-api';
import { format, addMinutes } from 'date-fns';
import { createPaymentIntent } from '@/lib/stripe-server-client';
import { buildBookingApiUrl } from '@/lib/api-config';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export type { Booking }; // Re-export for consumers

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

export function useBookings(role: 'client' | 'stylist' = 'client') {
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
      
      const queryParams = new URLSearchParams();
      if (status) queryParams.append('status', status);
      queryParams.append('limit', limit.toString());
      queryParams.append('offset', offset.toString());
      // Pass role to filter appropriately on backend
      queryParams.append('role', role);

      const response = await fetch(buildBookingApiUrl(`/bookings?${queryParams.toString()}`), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        // Try to get error message from response
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to fetch bookings: ${response.statusText}`);
      }

      const result: BookingResponse = await response.json();
      
      const fetchedBookings = result.bookings || [];
      setBookings(fetchedBookings);
      
      return { 
        bookings: fetchedBookings, 
        total: result.pagination?.total || fetchedBookings.length 
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch bookings';
      setError(errorMessage);
      logger.error('Error fetching bookings:', err);
      // Don't rethrow, just let the error state handle UI
      // throw err; 
      // Original code threw error, let's keep consistency if needed, 
      // but usually hooks shouldn't crash. 
      // The original code: throw err;
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded, role, getToken]);

  // Create a new booking
  const createBooking = useCallback(async (bookingData: CreateBookingData): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      // Use Directus SDK to create the booking
      const directusBooking = await createBookingDirectus(bookingData, user.id, user);
      const booking = directusBooking as Booking;

      // Add to local state
      setBookings(prev => [booking, ...prev]);

      return booking;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create booking';
      setError(errorMessage);
      logger.error('Error creating booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded, getToken]);

  // Get a specific booking
  const getBooking = useCallback(async (bookingId: number): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}`), {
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

      const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}`), {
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

  // Reschedule a booking
  const rescheduleBooking = useCallback(async (
    bookingId: number,
    newDate: string,
    newTime: string
  ): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();

      // Calculate new end time based on service duration
      const booking = bookings.find(b => b.id === bookingId);
      if (!booking) {
        throw new Error('Booking not found');
      }

      const totalDuration = booking.services.reduce((sum, service) => sum + service.duration, 0);
      const appointmentDateTime = new Date(`${newDate}T${newTime}`);
      const endDateTime = addMinutes(appointmentDateTime, totalDuration);
      const endTime = format(endDateTime, 'HH:mm');

      // Try API endpoint first, fallback to Directus SDK
      let updatedBooking: Booking;

      try {
        const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}`), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            appointment_date: newDate,
            appointment_time: newTime,
            end_time: endTime,
            status: 'confirmed' // Keep as confirmed when rescheduling
          })
        });

        const result: BookingResponse = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to reschedule booking');
        }

        if (!result.booking) {
          throw new Error('No booking returned from API');
        }

        updatedBooking = result.booking;
      } catch (apiError) {
        logger.warn('API endpoint failed, trying Directus SDK:', apiError);
        // Fallback: Update via Directus SDK
        const { updateItem } = await import('@directus/sdk');
        const { createDirectus, rest, staticToken } = await import('@directus/sdk');

        const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
        const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || '';

        const directus = createDirectus(DIRECTUS_URL)
          .with(rest())
          .with(staticToken(DIRECTUS_TOKEN));

        // Try bookings collection first, then appointments
        try {
          const updated = await directus.request(
            updateItem('bookings', bookingId, {
              appointment_date: newDate,
              appointment_time: newTime,
              end_time: endTime,
              status: 'confirmed'
            })
          );
          updatedBooking = { ...booking, ...updated } as Booking;
        } catch (err) {
          // Try appointments collection
          const updated = await directus.request(
            updateItem('appointments', bookingId, {
              appointment_date: newDate,
              appointment_time: newTime,
              end_time: endTime,
              status: 'confirmed'
            })
          );
          updatedBooking = { ...booking, ...updated } as Booking;
        }
      }

      // Update local state
      setBookings(prev =>
        prev.map(booking =>
          booking.id === bookingId ? updatedBooking : booking
        )
      );

      return updatedBooking;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reschedule booking';
      setError(errorMessage);
      logger.error('Error rescheduling booking:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, isLoaded, getToken, bookings]);

  // Cancel a booking with optional refund
  const cancelBooking = useCallback(async (
    bookingId: number,
    reason?: string,
    refundPayment: boolean = true
  ): Promise<Booking> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const token = await getToken();
      const booking = bookings.find(b => b.id === bookingId);

      if (!booking) {
        throw new Error('Booking not found');
      }

      // If refund is requested and payment was made, process refund first
      if (refundPayment && booking.payment_status === 'paid' && booking.payment_intent_id) {
        try {
          const refundResponse = await fetch(`${API_BASE_URL}/api/payments/refund`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              paymentIntentId: booking.payment_intent_id,
              amount: booking.total_amount * 100, // Convert to cents
              reason: reason || 'requested_by_customer',
              metadata: {
                bookingId: bookingId.toString(),
                userId: user.id,
                cancellationReason: reason || 'customer_request'
              }
            })
          });

          if (!refundResponse.ok) {
            const refundError = await refundResponse.json();
            logger.warn('Refund failed, continuing with cancellation:', refundError);
            // Continue with cancellation even if refund fails
          } else {
            logger.debug('Refund processed successfully');
          }
        } catch (refundError) {
          logger.warn('Refund error, continuing with cancellation:', refundError);
          // Continue with cancellation even if refund fails
        }
      }

      // Cancel the booking
      const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}/cancel`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          reason,
          refund_processed: refundPayment && booking.payment_status === 'paid'
        })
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
  }, [user, isLoaded, getToken, bookings]);

  // Check stylist availability
  const checkAvailability = useCallback(async (stylistId: number, date: string) => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    try {
      const token = await getToken();

      const response = await fetch(buildBookingApiUrl('/bookings/availability'), {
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

  // Initial load and periodic refresh
  useEffect(() => {
    if (user && isLoaded) {
      fetchBookings().catch(logger.error);
      
      // Add periodic refresh for "real-time" updates
      const intervalId = setInterval(() => {
        fetchBookings().catch(logger.error);
      }, 15000); // 15 seconds
      
      return () => clearInterval(intervalId);
    }
  }, [user, isLoaded, fetchBookings]);

  // Update booking status
  const updateBookingStatus = useCallback(async (bookingId: string, status: string) => {
    if (!user || !isLoaded) return;

    try {
      const token = await getToken();
      const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}`), {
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

  // Check payment status for a specific booking
  const checkPaymentStatus = useCallback(async (bookingId: number): Promise<{ status: string; payment_status: string }> => {
    if (!user || !isLoaded) {
      throw new Error('User not authenticated');
    }

    try {
      const token = await getToken();
      const response = await fetch(buildBookingApiUrl(`/bookings/${bookingId}/status`), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        // Fallback to getting full booking if status endpoint doesn't exist
        const booking = await getBooking(bookingId);
        return { status: booking.status, payment_status: booking.payment_status || 'pending' };
      }

      const result = await response.json();
      
      // Update local state if the status changed
      if (result.status) {
        setBookings(prev => 
          prev.map(b => b.id === bookingId ? { ...b, status: result.status, payment_status: result.payment_status } : b)
        );
      }

      return { 
        status: result.status, 
        payment_status: result.payment_status || (result.status === 'confirmed' ? 'paid' : 'pending')
      };
    } catch (err) {
      logger.error('Error checking payment status:', err);
      // Fallback
      const booking = await getBooking(bookingId);
      return { status: booking.status, payment_status: booking.payment_status || 'pending' };
    }
  }, [user, isLoaded, getToken, getBooking]);

  return {
    bookings,
    loading,
    error,
    fetchBookings,
    createBooking,
    getBooking,
    updateBooking,
    rescheduleBooking,
    cancelBooking,
    checkAvailability,
    updateBookingStatus,
    checkPaymentStatus,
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
  getToken: (options?: { template: string }) => Promise<string | null>
): Promise<BookingWithPaymentResult> {
  if (!user) {
    throw new Error('User not authenticated');
  }

  try {
    // Request a token specifically for the Stripe service
    const token = await getToken({ template: 'stripe-api' });

    // 1. Create booking with pending_payment status
    const directusBooking = await createBookingDirectus(
      { ...bookingData, paymentMethod: bookingData.paymentMethod || 'card' },
      user.id,
      user
    );
    const booking = directusBooking as Booking;

    // 2. Create payment intent via stripe-server
    const paymentResult = await createPaymentIntent(
      {
        bookingId: booking.id,
        amount: bookingData.totalAmount,
        currency: 'eur',
        customerEmail: user.emailAddresses?.[0]?.emailAddress || user.primaryEmailAddress?.emailAddress || undefined,
        customerName: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
        userId: user.id,
        savePaymentMethod: true,
        metadata: {
          bookingId: booking.id.toString(),
          userId: user.id,
          stylistId: bookingData.stylistId.toString(),
        },
        description: `Booking #${booking.id} - ${bookingData.services.map(s => s.name).join(', ')}`,
      },
      token || ''
    );

    if (!paymentResult.clientSecret) {
      // If payment intent creation fails, we might want to cancel the booking
      throw new Error('Failed to create payment intent: No client secret returned');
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
  } catch (err: any) {
    // Log the full error object to see validation details from Directus
    const errorDetails = err.errors ? JSON.stringify(err.errors, null, 2) : err.message;
    logger.error('Error creating booking with payment:', {
      message: err.message,
      details: errorDetails,
      fullError: err
    });
    // Re-throw a more informative error
    throw new Error(`Failed to create booking: ${errorDetails}`);
  }
}