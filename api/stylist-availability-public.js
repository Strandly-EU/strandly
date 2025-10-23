const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// Get stylist availability for booking (public endpoint)
router.get('/:stylistId', async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { startDate, endDate } = req.query;

    // Validate stylistId
    if (!stylistId || isNaN(parseInt(stylistId))) {
      return res.status(400).json({
        error: 'Invalid stylist ID',
        code: 'INVALID_STYLIST_ID'
      });
    }

    // Build filter for available slots only
    let filter = supabase
      .from('stylist_availability')
      .select(`
        id,
        date,
        start_time,
        end_time,
        type,
        title,
        notes
      `)
      .eq('stylist_id', stylistId)
      .eq('type', 'available')
      .gte('date', new Date().toISOString().split('T')[0]); // Only future dates

    if (startDate) {
      filter = filter.gte('date', startDate);
    }
    if (endDate) {
      filter = filter.lte('date', endDate);
    }

    const { data: availability, error } = await filter.order('date', { ascending: true });

    if (error) {
      console.error('Error fetching public availability:', error);
      return res.status(500).json({
        error: 'Failed to fetch availability',
        code: 'FETCH_ERROR',
        details: error.message
      });
    }

    // Get existing bookings to filter out unavailable times
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('appointment_date, appointment_time, end_time, status')
      .eq('stylist_id', stylistId)
      .in('status', ['confirmed', 'pending'])
      .gte('appointment_date', new Date().toISOString().split('T')[0]);

    if (bookingsError) {
      console.error('Error fetching bookings:', bookingsError);
      // Continue without filtering by bookings
    }

    // Filter out booked times from availability
    const availableSlots = availability?.filter(slot => {
      const slotDate = slot.date;
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;

      // Check if any booking conflicts with this slot
      const hasConflict = bookings?.some(booking => {
        if (booking.appointment_date !== slotDate) return false;
        
        const bookingStart = booking.appointment_time;
        const bookingEnd = booking.end_time || booking.appointment_time;
        
        // Check for overlap
        return (
          (slotStart >= bookingStart && slotStart < bookingEnd) ||
          (slotEnd > bookingStart && slotEnd <= bookingEnd) ||
          (slotStart <= bookingStart && slotEnd >= bookingEnd)
        );
      });

      return !hasConflict;
    }) || [];

    res.json({
      success: true,
      data: availableSlots,
      message: 'Availability retrieved successfully'
    });
  } catch (error) {
    console.error('Public availability fetch error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Get available time slots for a specific date
router.get('/:stylistId/slots/:date', async (req, res) => {
  try {
    const { stylistId, date } = req.params;

    // Validate inputs
    if (!stylistId || isNaN(parseInt(stylistId))) {
      return res.status(400).json({
        error: 'Invalid stylist ID',
        code: 'INVALID_STYLIST_ID'
      });
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        error: 'Invalid date format. Use YYYY-MM-DD',
        code: 'INVALID_DATE_FORMAT'
      });
    }

    // Check if date is in the past
    const requestedDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (requestedDate < today) {
      return res.status(400).json({
        error: 'Cannot book appointments in the past',
        code: 'PAST_DATE_NOT_ALLOWED'
      });
    }

    // Get availability for the specific date
    const { data: availability, error: availabilityError } = await supabase
      .from('stylist_availability')
      .select(`
        id,
        start_time,
        end_time,
        title,
        notes
      `)
      .eq('stylist_id', stylistId)
      .eq('date', date)
      .eq('type', 'available')
      .order('start_time', { ascending: true });

    if (availabilityError) {
      console.error('Error fetching availability for date:', availabilityError);
      return res.status(500).json({
        error: 'Failed to fetch availability for date',
        code: 'FETCH_ERROR'
      });
    }

    // Get existing bookings for the date
    const { data: bookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('appointment_time, end_time, status')
      .eq('stylist_id', stylistId)
      .eq('appointment_date', date)
      .in('status', ['confirmed', 'pending']);

    if (bookingsError) {
      console.error('Error fetching bookings for date:', bookingsError);
      // Continue without filtering by bookings
    }

    // Generate available time slots
    const availableSlots = [];
    const slotDuration = 30; // 30-minute slots

    availability?.forEach(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      
      // Parse times
      const [startHour, startMin] = slotStart.split(':').map(Number);
      const [endHour, endMin] = slotEnd.split(':').map(Number);
      
      const startMinutes = startHour * 60 + startMin;
      const endMinutes = endHour * 60 + endMin;
      
      // Generate 30-minute slots within this availability window
      for (let time = startMinutes; time < endMinutes; time += slotDuration) {
        const slotHour = Math.floor(time / 60);
        const slotMin = time % 60;
        const timeString = `${slotHour.toString().padStart(2, '0')}:${slotMin.toString().padStart(2, '0')}`;
        
        // Check if this slot is already booked
        const isBooked = bookings?.some(booking => {
          const bookingStart = booking.appointment_time;
          const bookingEnd = booking.end_time || booking.appointment_time;
          
          // Check if the slot overlaps with any booking
          return (
            timeString >= bookingStart && timeString < bookingEnd
          );
        });
        
        if (!isBooked) {
          availableSlots.push({
            time: timeString,
            available: true,
            slot_info: {
              title: slot.title,
              notes: slot.notes
            }
          });
        }
      }
    });

    res.json({
      success: true,
      data: {
        date,
        available_slots: availableSlots,
        total_slots: availableSlots.length
      },
      message: 'Available time slots retrieved successfully'
    });
  } catch (error) {
    console.error('Time slots fetch error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Check if a specific time slot is available
router.post('/:stylistId/check-availability', async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { date, startTime, endTime } = req.body;

    // Validate inputs
    if (!stylistId || isNaN(parseInt(stylistId))) {
      return res.status(400).json({
        error: 'Invalid stylist ID',
        code: 'INVALID_STYLIST_ID'
      });
    }

    if (!date || !startTime || !endTime) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'MISSING_FIELDS',
        details: {
          required: ['date', 'startTime', 'endTime']
        }
      });
    }

    // Check if stylist has availability for this time slot
    const { data: availability, error: availabilityError } = await supabase
      .from('stylist_availability')
      .select('id, start_time, end_time, type')
      .eq('stylist_id', stylistId)
      .eq('date', date)
      .eq('type', 'available');

    if (availabilityError) {
      console.error('Error checking availability:', availabilityError);
      return res.status(500).json({
        error: 'Failed to check availability',
        code: 'AVAILABILITY_CHECK_ERROR'
      });
    }

    // Check if the requested time falls within available hours
    const isTimeSlotAvailable = availability?.some(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      return (
        startTime >= slotStart && 
        endTime <= slotEnd
      );
    });

    if (!isTimeSlotAvailable) {
      return res.json({
        success: true,
        available: false,
        reason: 'Time slot not within stylist availability',
        available_slots: availability || []
      });
    }

    // Check for conflicting bookings
    const { data: conflictingBookings, error: bookingsError } = await supabase
      .from('bookings')
      .select('id, appointment_time, end_time, status')
      .eq('stylist_id', stylistId)
      .eq('appointment_date', date)
      .in('status', ['confirmed', 'pending']);

    if (bookingsError) {
      console.error('Error checking bookings:', bookingsError);
      return res.status(500).json({
        error: 'Failed to check for conflicts',
        code: 'BOOKINGS_CHECK_ERROR'
      });
    }

    // Check if time slot conflicts with existing bookings
    const hasConflict = conflictingBookings?.some(booking => {
      const bookingStart = booking.appointment_time;
      const bookingEnd = booking.end_time || booking.appointment_time;
      
      // Check for overlap
      return (
        (startTime >= bookingStart && startTime < bookingEnd) ||
        (endTime > bookingStart && endTime <= bookingEnd) ||
        (startTime <= bookingStart && endTime >= bookingEnd)
      );
    });

    res.json({
      success: true,
      available: !hasConflict,
      reason: hasConflict ? 'Time slot conflicts with existing booking' : null,
      conflicting_bookings: hasConflict ? conflictingBookings : []
    });
  } catch (error) {
    console.error('Availability check error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;

