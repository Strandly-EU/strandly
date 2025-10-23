const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secure-jwt-secret-key';

// Authentication middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ 
      error: 'Access token required',
      code: 'MISSING_TOKEN'
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Verify user exists and is active
    const { data: user, error } = await supabase
      .from('directus_users')
      .select('id, email, status, role_id, clerk_user_id, first_name, last_name')
      .eq('id', decoded.userId)
      .eq('status', 'active')
      .single();

    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid token or user not found',
        code: 'INVALID_TOKEN'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ 
      error: 'Invalid or expired token',
      code: 'INVALID_TOKEN'
    });
  }
};

// Create a new booking
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      stylistId,
      appointmentDate,
      appointmentTime,
      services,
      totalAmount,
      discountAmount,
      promoCode,
      notes,
      paymentMethod
    } = req.body;

    // Validate required fields
    if (!stylistId || !appointmentDate || !appointmentTime || !services || !totalAmount) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'VALIDATION_ERROR',
        details: {
          required: ['stylistId', 'appointmentDate', 'appointmentTime', 'services', 'totalAmount']
        }
      });
    }

    // Validate services array
    if (!Array.isArray(services) || services.length === 0) {
      return res.status(400).json({
        error: 'Services must be a non-empty array',
        code: 'VALIDATION_ERROR'
      });
    }

    // Check if stylist exists and is active
    const { data: stylist, error: stylistError } = await supabase
      .from('stylists')
      .select('id, first_name, last_name, status')
      .eq('id', stylistId)
      .eq('status', 'active')
      .single();

    if (stylistError || !stylist) {
      return res.status(404).json({
        error: 'Stylist not found or inactive',
        code: 'STYLIST_NOT_FOUND'
      });
    }

    // Calculate end time based on services duration
    const totalDuration = services.reduce((total, service) => total + (service.duration || 0), 0);
    const [hours, minutes] = appointmentTime.split(':').map(Number);
    const startTimeMinutes = hours * 60 + minutes;
    const endTimeMinutes = startTimeMinutes + totalDuration;
    const endHours = Math.floor(endTimeMinutes / 60);
    const endMins = endTimeMinutes % 60;
    const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;

    // Check stylist availability
    const { data: availabilitySlots, error: availabilityError } = await supabase
      .from('stylist_availability')
      .select('id, start_time, end_time, type')
      .eq('stylist_id', stylistId)
      .eq('date', appointmentDate)
      .eq('type', 'available');

    if (availabilityError) {
      console.error('Error checking availability:', availabilityError);
      return res.status(500).json({
        error: 'Failed to check stylist availability',
        code: 'AVAILABILITY_CHECK_ERROR'
      });
    }

    // Check if the requested time slot falls within available hours
    const isTimeSlotAvailable = availabilitySlots?.some(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      return (
        appointmentTime >= slotStart && 
        endTime <= slotEnd
      );
    });

    if (!isTimeSlotAvailable) {
      return res.status(409).json({
        error: 'Time slot is not available',
        code: 'TIME_SLOT_UNAVAILABLE',
        details: {
          stylistId,
          appointmentDate,
          appointmentTime,
          endTime,
          availableSlots: availabilitySlots || []
        }
      });
    }

    // Check for conflicting bookings
    const { data: conflictingBookings, error: conflictError } = await supabase
      .from('bookings')
      .select('id, appointment_time, end_time')
      .eq('stylist_id', stylistId)
      .eq('appointment_date', appointmentDate)
      .eq('status', 'confirmed')
      .neq('status', 'cancelled');

    if (conflictError) {
      console.error('Error checking conflicts:', conflictError);
      return res.status(500).json({
        error: 'Failed to check booking conflicts',
        code: 'CONFLICT_CHECK_ERROR'
      });
    }

    // Check if time slot conflicts with existing bookings
    const hasTimeConflict = conflictingBookings?.some(booking => {
      const bookingStart = booking.appointment_time;
      const bookingEnd = booking.end_time || booking.appointment_time;
      
      // Check for overlap
      return (
        (appointmentTime >= bookingStart && appointmentTime < bookingEnd) ||
        (endTime > bookingStart && endTime <= bookingEnd) ||
        (appointmentTime <= bookingStart && endTime >= bookingEnd)
      );
    });

    if (hasTimeConflict) {
      return res.status(409).json({
        error: 'Time slot conflicts with existing booking',
        code: 'TIME_SLOT_CONFLICT',
        details: {
          stylistId,
          appointmentDate,
          appointmentTime,
          endTime,
          conflictingBookings: conflictingBookings || []
        }
      });
    }

    // Create the booking
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .insert({
        stylist_id: stylistId,
        user_id: req.user.id,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        end_time: endTime,
        services: services,
        total_amount: totalAmount,
        discount_amount: discountAmount || 0,
        promo_code: promoCode || null,
        status: 'confirmed',
        notes: notes || null,
        payment_method: paymentMethod || null,
        calendar_integration_status: 'not_created'
      })
      .select()
      .single();

    if (bookingError) {
      console.error('Booking creation error:', bookingError);
      return res.status(500).json({
        error: 'Failed to create booking',
        code: 'BOOKING_CREATION_ERROR',
        details: bookingError.message
      });
    }

    // Log the booking creation
    await supabase
      .from('audit_logs')
      .insert({
        user_id: req.user.id,
        action: 'booking_created',
        resource_type: 'appointment',
        resource_id: booking.id,
        new_values: {
          stylist_id: stylistId,
          appointment_date: appointmentDate,
          appointment_time: appointmentTime,
          total_amount: totalAmount
        },
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      });

    res.status(201).json({
      success: true,
      booking: {
        id: booking.id,
        stylist: {
          id: stylist.id,
          name: `${stylist.first_name} ${stylist.last_name}`
        },
        appointmentDate,
        appointmentTime,
        endTime,
        services,
        totalAmount,
        discountAmount: discountAmount || 0,
        promoCode: promoCode || null,
        status: 'confirmed',
        notes: notes || null,
        paymentMethod: paymentMethod || null,
        createdAt: booking.created_at
      }
    });

  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Get user's bookings
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    let query = supabase
      .from('bookings')
      .select(`
        id,
        appointment_date,
        appointment_time,
        end_time,
        services,
        total_amount,
        discount_amount,
        promo_code,
        status,
        notes,
        payment_method,
        date_created,
        date_updated,
        stylists!inner(
          id,
          first_name,
          last_name,
          location_city,
          cover_image
        )
      `)
      .eq('user_id', req.user.id)
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false })
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    if (status) {
      query = query.eq('status', status);
    }

    const { data: bookings, error } = await query;

    if (error) {
      console.error('Error fetching bookings:', error);
      return res.status(500).json({
        error: 'Failed to fetch bookings',
        code: 'FETCH_ERROR'
      });
    }

    res.json({
      success: true,
      bookings: bookings || [],
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: bookings?.length || 0
      }
    });

  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Get a specific booking
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const { data: booking, error } = await supabase
      .from('bookings')
      .select(`
        id,
        appointment_date,
        appointment_time,
        end_time,
        services,
        total_amount,
        discount_amount,
        promo_code,
        status,
        notes,
        payment_method,
        date_created,
        date_updated,
        stylists!inner(
          id,
          first_name,
          last_name,
          location_city,
          location_address,
          cover_image,
          social_instagram,
          social_facebook,
          social_whatsapp
        )
      `)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (error || !booking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      booking
    });

  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Update booking status (cancel, reschedule)
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes, appointmentDate, appointmentTime } = req.body;

    // Validate status if provided
    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'Invalid status',
        code: 'VALIDATION_ERROR',
        details: {
          validStatuses
        }
      });
    }

    // Check if booking exists and belongs to user
    const { data: existingBooking, error: fetchError } = await supabase
      .from('bookings')
      .select('id, status, stylist_id, appointment_date, appointment_time')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (fetchError || !existingBooking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    // Prepare update data
    const updateData = {
      updated_at: new Date().toISOString()
    };

    if (status) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;
    if (appointmentDate) updateData.appointment_date = appointmentDate;
    if (appointmentTime) updateData.appointment_time = appointmentTime;

    // Update the booking
    const { data: updatedBooking, error: updateError } = await supabase
      .from('bookings')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Booking update error:', updateError);
      return res.status(500).json({
        error: 'Failed to update booking',
        code: 'UPDATE_ERROR'
      });
    }

    // Log the update
    await supabase
      .from('audit_logs')
      .insert({
        user_id: req.user.id,
        action: 'booking_updated',
        resource_type: 'appointment',
        resource_id: id,
        old_values: existingBooking,
        new_values: updateData,
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      });

    res.json({
      success: true,
      booking: updatedBooking
    });

  } catch (error) {
    console.error('Error updating booking:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Cancel a booking
router.patch('/:id/cancel', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Check if booking exists and belongs to user
    const { data: existingBooking, error: fetchError } = await supabase
      .from('bookings')
      .select('id, status, appointment_date, appointment_time')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();

    if (fetchError || !existingBooking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    // Check if booking can be cancelled
    if (existingBooking.status === 'cancelled') {
      return res.status(400).json({
        error: 'Booking is already cancelled',
        code: 'ALREADY_CANCELLED'
      });
    }

    if (existingBooking.status === 'completed') {
      return res.status(400).json({
        error: 'Cannot cancel completed booking',
        code: 'CANNOT_CANCEL_COMPLETED'
      });
    }

    // Update booking status to cancelled
    const { data: updatedBooking, error: updateError } = await supabase
      .from('bookings')
      .update({
        status: 'cancelled',
        notes: reason ? `Cancelled: ${reason}` : 'Cancelled by client',
        cancellation_reason: reason || 'Cancelled by client'
      })
      .eq('id', id)
      .eq('user_id', req.user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Booking cancellation error:', updateError);
      return res.status(500).json({
        error: 'Failed to cancel booking',
        code: 'CANCELLATION_ERROR'
      });
    }

    // Log the cancellation
    await supabase
      .from('audit_logs')
      .insert({
        user_id: req.user.id,
        action: 'booking_cancelled',
        resource_type: 'appointment',
        resource_id: id,
        old_values: existingBooking,
        new_values: { status: 'cancelled', reason },
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      });

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
      booking: updatedBooking
    });

  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Check stylist availability
router.post('/availability', authenticateToken, async (req, res) => {
  try {
    const { stylistId, date } = req.body;

    if (!stylistId || !date) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'VALIDATION_ERROR',
        details: {
          required: ['stylistId', 'date']
        }
      });
    }

    // Get stylist's working hours (you might want to add this to your stylists table)
    // Default to 8-5 weekdays
    const workingHours = {
      start: '08:00',
      end: '17:00'
    };

    // Get existing bookings for the date
    const { data: existingBookings, error } = await supabase
      .from('bookings')
      .select('appointment_time, end_time, services')
      .eq('stylist_id', stylistId)
      .eq('appointment_date', date)
      .eq('status', 'confirmed')
      .neq('status', 'cancelled');

    if (error) {
      console.error('Error fetching availability:', error);
      return res.status(500).json({
        error: 'Failed to check availability',
        code: 'AVAILABILITY_CHECK_ERROR'
      });
    }

    // Generate available time slots
    const timeSlots = [];
    const [startHour, startMin] = workingHours.start.split(':').map(Number);
    const [endHour, endMin] = workingHours.end.split(':').map(Number);
    
    const startTimeMinutes = startHour * 60 + startMin;
    const endTimeMinutes = endHour * 60 + endMin;
    
    for (let minutes = startTimeMinutes; minutes < endTimeMinutes; minutes += 30) {
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;
      const timeString = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
      
      // Check if this time slot is available
      const isAvailable = !existingBookings?.some(booking => {
        const [bookingHour, bookingMin] = booking.appointment_time.split(':').map(Number);
        const [endHour, endMin] = booking.end_time.split(':').map(Number);
        const bookingStartMinutes = bookingHour * 60 + bookingMin;
        const bookingEndMinutes = endHour * 60 + endMin;
        
        return minutes >= bookingStartMinutes && minutes < bookingEndMinutes;
      });

      timeSlots.push({
        time: timeString,
        available: isAvailable
      });
    }

    res.json({
      success: true,
      date,
      stylistId,
      timeSlots,
      workingHours
    });

  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;
