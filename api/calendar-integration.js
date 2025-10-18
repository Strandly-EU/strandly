const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');
const googleCalendarService = require('../src/lib/google-calendar-service');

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

// Create calendar event for booking
router.post('/create-event/:bookingId', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Get booking details
    const { data: booking, error: bookingError } = await supabase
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
        notes,
        stylists!inner(
          id,
          first_name,
          last_name,
          email,
          location_address,
          location_city
        )
      `)
      .eq('id', bookingId)
      .eq('user_id', req.user.id)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    // Prepare booking data for calendar service
    const bookingData = {
      user: {
        email: req.user.email,
        name: `${req.user.first_name} ${req.user.last_name}`
      },
      stylist: {
        name: `${booking.stylists.first_name} ${booking.stylists.last_name}`,
        email: booking.stylists.email,
        address: booking.stylists.location_address || booking.stylists.location_city
      },
      appointmentDate: booking.appointment_date,
      appointmentTime: booking.appointment_time,
      endTime: booking.end_time,
      services: booking.services,
      totalAmount: booking.total_amount,
      discountAmount: booking.discount_amount,
      promoCode: booking.promo_code,
      notes: booking.notes
    };

    // Create calendar event
    const result = await googleCalendarService.createBookingEvent(bookingData);

    if (result.success) {
      // Update booking with calendar event ID
      await supabase
        .from('bookings')
        .update({
          google_calendar_event_id: result.eventId,
          calendar_integration_status: 'created',
          calendar_integration_error: null
        })
        .eq('id', bookingId);

      res.json({
        success: true,
        eventId: result.eventId,
        eventLink: result.eventLink,
        message: 'Calendar event created successfully'
      });
    } else {
      // Update booking with error status
      await supabase
        .from('bookings')
        .update({
          calendar_integration_status: 'failed',
          calendar_integration_error: result.error
        })
        .eq('id', bookingId);

      res.status(500).json({
        success: false,
        error: 'Failed to create calendar event',
        details: result.error
      });
    }

  } catch (error) {
    console.error('Calendar integration error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Update calendar event
router.patch('/update-event/:bookingId', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select(`
        id,
        google_calendar_event_id,
        appointment_date,
        appointment_time,
        end_time,
        services,
        total_amount,
        discount_amount,
        promo_code,
        notes,
        stylists!inner(
          id,
          first_name,
          last_name,
          email,
          location_address,
          location_city
        )
      `)
      .eq('id', bookingId)
      .eq('user_id', req.user.id)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    if (!booking.google_calendar_event_id) {
      return res.status(400).json({
        error: 'No calendar event found for this booking',
        code: 'NO_CALENDAR_EVENT'
      });
    }

    // Prepare booking data for calendar service
    const bookingData = {
      user: {
        email: req.user.email,
        name: `${req.user.first_name} ${req.user.last_name}`
      },
      stylist: {
        name: `${booking.stylists.first_name} ${booking.stylists.last_name}`,
        email: booking.stylists.email,
        address: booking.stylists.location_address || booking.stylists.location_city
      },
      appointmentDate: booking.appointment_date,
      appointmentTime: booking.appointment_time,
      endTime: booking.end_time,
      services: booking.services,
      totalAmount: booking.total_amount,
      discountAmount: booking.discount_amount,
      promoCode: booking.promo_code,
      notes: booking.notes
    };

    // Update calendar event
    const result = await googleCalendarService.updateBookingEvent(
      booking.google_calendar_event_id, 
      bookingData
    );

    if (result.success) {
      // Update booking status
      await supabase
        .from('bookings')
        .update({
          calendar_integration_status: 'updated',
          calendar_integration_error: null
        })
        .eq('id', bookingId);

      res.json({
        success: true,
        eventId: result.eventId,
        message: 'Calendar event updated successfully'
      });
    } else {
      // Update booking with error status
      await supabase
        .from('bookings')
        .update({
          calendar_integration_status: 'failed',
          calendar_integration_error: result.error
        })
        .eq('id', bookingId);

      res.status(500).json({
        success: false,
        error: 'Failed to update calendar event',
        details: result.error
      });
    }

  } catch (error) {
    console.error('Calendar update error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Delete calendar event
router.delete('/delete-event/:bookingId', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Get booking details
    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('id, google_calendar_event_id')
      .eq('id', bookingId)
      .eq('user_id', req.user.id)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({
        error: 'Booking not found',
        code: 'BOOKING_NOT_FOUND'
      });
    }

    if (!booking.google_calendar_event_id) {
      return res.status(400).json({
        error: 'No calendar event found for this booking',
        code: 'NO_CALENDAR_EVENT'
      });
    }

    // Delete calendar event
    const result = await googleCalendarService.deleteBookingEvent(booking.google_calendar_event_id);

    if (result.success) {
      // Update booking status
      await supabase
        .from('bookings')
        .update({
          google_calendar_event_id: null,
          calendar_integration_status: 'not_created',
          calendar_integration_error: null
        })
        .eq('id', bookingId);

      res.json({
        success: true,
        message: 'Calendar event deleted successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to delete calendar event',
        details: result.error
      });
    }

  } catch (error) {
    console.error('Calendar deletion error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Get Google Calendar authorization URL
router.get('/auth-url', authenticateToken, async (req, res) => {
  try {
    const authUrl = googleCalendarService.getAuthUrl();
    
    res.json({
      success: true,
      authUrl,
      message: 'Use this URL to authorize Google Calendar access'
    });
  } catch (error) {
    console.error('Auth URL generation error:', error);
    res.status(500).json({
      error: 'Failed to generate authorization URL',
      code: 'AUTH_URL_ERROR'
    });
  }
});

// Handle Google Calendar OAuth callback
router.post('/oauth-callback', authenticateToken, async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        error: 'Authorization code required',
        code: 'MISSING_CODE'
      });
    }

    // Exchange code for tokens
    const result = await googleCalendarService.getTokensFromCode(code);

    if (result.success) {
      // Store tokens for the user (you might want to store these in a user_tokens table)
      // For now, we'll just return success
      res.json({
        success: true,
        message: 'Google Calendar access authorized successfully',
        hasRefreshToken: !!result.tokens.refresh_token
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to authorize Google Calendar access',
        details: result.error
      });
    }

  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;

