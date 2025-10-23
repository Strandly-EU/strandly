const express = require('express');
const router = express.Router();
const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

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
    // Verify token with Clerk
    const response = await fetch(`https://api.clerk.com/v1/sessions/${token}/verify`, {
      headers: {
        'Authorization': `Bearer ${process.env.CLERK_SECRET_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return res.status(401).json({ 
        error: 'Invalid or expired token',
        code: 'INVALID_TOKEN'
      });
    }

    const userData = await response.json();
    req.user = userData;
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(401).json({ 
      error: 'Token verification failed',
      code: 'TOKEN_VERIFICATION_ERROR'
    });
  }
};

// Get stylist availability
router.get('/:stylistId', authenticateToken, async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { startDate, endDate, type } = req.query;

    // Build filter
    let filter = supabase
      .from('stylist_availability')
      .select('*')
      .eq('stylist_id', stylistId);

    if (startDate) {
      filter = filter.gte('date', startDate);
    }
    if (endDate) {
      filter = filter.lte('date', endDate);
    }
    if (type) {
      filter = filter.eq('type', type);
    }

    const { data: availability, error } = await filter.order('date', { ascending: true });

    if (error) {
      console.error('Error fetching availability:', error);
      return res.status(500).json({
        error: 'Failed to fetch availability',
        code: 'FETCH_ERROR',
        details: error.message
      });
    }

    res.json({
      success: true,
      data: availability || []
    });
  } catch (error) {
    console.error('Availability fetch error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Create availability slot
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      stylistId,
      date,
      startTime,
      endTime,
      type,
      title,
      notes,
      isRecurring,
      recurringPattern,
      recurringEndDate
    } = req.body;

    // Validate required fields
    if (!stylistId || !date || !startTime || !endTime || !type) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'VALIDATION_ERROR',
        details: {
          required: ['stylistId', 'date', 'startTime', 'endTime', 'type']
        }
      });
    }

    // Validate time format
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      return res.status(400).json({
        error: 'Invalid time format',
        code: 'VALIDATION_ERROR',
        details: 'Time must be in HH:MM format'
      });
    }

    // Validate date
    const slotDate = new Date(date);
    if (isNaN(slotDate.getTime())) {
      return res.status(400).json({
        error: 'Invalid date format',
        code: 'VALIDATION_ERROR',
        details: 'Date must be in YYYY-MM-DD format'
      });
    }

    // Check if slot is in the past
    const now = new Date();
    const slotDateTime = new Date(`${date}T${startTime}`);
    if (slotDateTime < now) {
      return res.status(400).json({
        error: 'Cannot create availability in the past',
        code: 'VALIDATION_ERROR'
      });
    }

    // Check for overlapping slots
    const { data: overlappingSlots, error: overlapError } = await supabase
      .from('stylist_availability')
      .select('id, start_time, end_time, type')
      .eq('stylist_id', stylistId)
      .eq('date', date)
      .neq('type', 'unavailable');

    if (overlapError) {
      console.error('Error checking overlaps:', overlapError);
      return res.status(500).json({
        error: 'Failed to check for overlapping slots',
        code: 'OVERLAP_CHECK_ERROR'
      });
    }

    // Check for time conflicts
    const hasOverlap = overlappingSlots?.some(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      return (
        (startTime >= slotStart && startTime < slotEnd) ||
        (endTime > slotStart && endTime <= slotEnd) ||
        (startTime <= slotStart && endTime >= slotEnd)
      );
    });

    if (hasOverlap && type === 'available') {
      return res.status(409).json({
        error: 'Time slot overlaps with existing availability',
        code: 'TIME_OVERLAP',
        details: {
          stylistId,
          date,
          startTime,
          endTime
        }
      });
    }

    // Create the availability slot
    const { data: availability, error: createError } = await supabase
      .from('stylist_availability')
      .insert({
        stylist_id: stylistId,
        date: date,
        start_time: startTime,
        end_time: endTime,
        type: type,
        title: title || null,
        notes: notes || null,
        is_recurring: isRecurring || false,
        recurring_pattern: recurringPattern || null,
        recurring_end_date: recurringEndDate || null
      })
      .select()
      .single();

    if (createError) {
      console.error('Availability creation error:', createError);
      return res.status(500).json({
        error: 'Failed to create availability slot',
        code: 'CREATION_ERROR',
        details: createError.message
      });
    }

    res.status(201).json({
      success: true,
      data: availability,
      message: 'Availability slot created successfully'
    });
  } catch (error) {
    console.error('Availability creation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Update availability slot
router.put('/:slotId', authenticateToken, async (req, res) => {
  try {
    const { slotId } = req.params;
    const {
      date,
      startTime,
      endTime,
      type,
      title,
      notes,
      isRecurring,
      recurringPattern,
      recurringEndDate
    } = req.body;

    // Validate time format if provided
    if (startTime && !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(startTime)) {
      return res.status(400).json({
        error: 'Invalid start time format',
        code: 'VALIDATION_ERROR'
      });
    }

    if (endTime && !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(endTime)) {
      return res.status(400).json({
        error: 'Invalid end time format',
        code: 'VALIDATION_ERROR'
      });
    }

    // Get existing slot to check for conflicts
    const { data: existingSlot, error: fetchError } = await supabase
      .from('stylist_availability')
      .select('*')
      .eq('id', slotId)
      .single();

    if (fetchError || !existingSlot) {
      return res.status(404).json({
        error: 'Availability slot not found',
        code: 'NOT_FOUND'
      });
    }

    // Check for overlapping slots (excluding current slot)
    const slotDate = date || existingSlot.date;
    const slotStartTime = startTime || existingSlot.start_time;
    const slotEndTime = endTime || existingSlot.end_time;

    const { data: overlappingSlots, error: overlapError } = await supabase
      .from('stylist_availability')
      .select('id, start_time, end_time, type')
      .eq('stylist_id', existingSlot.stylist_id)
      .eq('date', slotDate)
      .neq('id', slotId)
      .neq('type', 'unavailable');

    if (overlapError) {
      console.error('Error checking overlaps:', overlapError);
      return res.status(500).json({
        error: 'Failed to check for overlapping slots',
        code: 'OVERLAP_CHECK_ERROR'
      });
    }

    // Check for time conflicts
    const hasOverlap = overlappingSlots?.some(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      return (
        (slotStartTime >= slotStart && slotStartTime < slotEnd) ||
        (slotEndTime > slotStart && slotEndTime <= slotEnd) ||
        (slotStartTime <= slotStart && slotEndTime >= slotEnd)
      );
    });

    if (hasOverlap && (type === 'available' || existingSlot.type === 'available')) {
      return res.status(409).json({
        error: 'Time slot overlaps with existing availability',
        code: 'TIME_OVERLAP'
      });
    }

    // Update the availability slot
    const updateData = {};
    if (date !== undefined) updateData.date = date;
    if (startTime !== undefined) updateData.start_time = startTime;
    if (endTime !== undefined) updateData.end_time = endTime;
    if (type !== undefined) updateData.type = type;
    if (title !== undefined) updateData.title = title;
    if (notes !== undefined) updateData.notes = notes;
    if (isRecurring !== undefined) updateData.is_recurring = isRecurring;
    if (recurringPattern !== undefined) updateData.recurring_pattern = recurringPattern;
    if (recurringEndDate !== undefined) updateData.recurring_end_date = recurringEndDate;

    const { data: availability, error: updateError } = await supabase
      .from('stylist_availability')
      .update(updateData)
      .eq('id', slotId)
      .select()
      .single();

    if (updateError) {
      console.error('Availability update error:', updateError);
      return res.status(500).json({
        error: 'Failed to update availability slot',
        code: 'UPDATE_ERROR',
        details: updateError.message
      });
    }

    res.json({
      success: true,
      data: availability,
      message: 'Availability slot updated successfully'
    });
  } catch (error) {
    console.error('Availability update error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Delete availability slot
router.delete('/:slotId', authenticateToken, async (req, res) => {
  try {
    const { slotId } = req.params;

    // Check if slot exists
    const { data: existingSlot, error: fetchError } = await supabase
      .from('stylist_availability')
      .select('id, stylist_id, date, start_time')
      .eq('id', slotId)
      .single();

    if (fetchError || !existingSlot) {
      return res.status(404).json({
        error: 'Availability slot not found',
        code: 'NOT_FOUND'
      });
    }

    // Check if slot is in the past
    const now = new Date();
    const slotDateTime = new Date(`${existingSlot.date}T${existingSlot.start_time}`);
    if (slotDateTime < now) {
      return res.status(400).json({
        error: 'Cannot delete past availability slots',
        code: 'VALIDATION_ERROR'
      });
    }

    // Delete the availability slot
    const { error: deleteError } = await supabase
      .from('stylist_availability')
      .delete()
      .eq('id', slotId);

    if (deleteError) {
      console.error('Availability deletion error:', deleteError);
      return res.status(500).json({
        error: 'Failed to delete availability slot',
        code: 'DELETE_ERROR',
        details: deleteError.message
      });
    }

    res.json({
      success: true,
      message: 'Availability slot deleted successfully'
    });
  } catch (error) {
    console.error('Availability deletion error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

// Get availability for booking (public endpoint for clients)
router.get('/public/:stylistId', async (req, res) => {
  try {
    const { stylistId } = req.params;
    const { startDate, endDate } = req.query;

    // Build filter for available slots only
    let filter = supabase
      .from('stylist_availability')
      .select('date, start_time, end_time, type, title')
      .eq('stylist_id', stylistId)
      .eq('type', 'available');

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
        code: 'FETCH_ERROR'
      });
    }

    res.json({
      success: true,
      data: availability || []
    });
  } catch (error) {
    console.error('Public availability fetch error:', error);
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;

