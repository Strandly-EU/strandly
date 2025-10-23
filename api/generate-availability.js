const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { stylistId, startDate, endDate } = req.body;

    if (!stylistId || !startDate || !endDate) {
      return res.status(400).json({
        error: 'Missing required fields',
        code: 'MISSING_FIELDS',
        details: {
          required: ['stylistId', 'startDate', 'endDate']
        }
      });
    }

    // Get recurring availability for the stylist
    const { data: recurringAvailability, error: recurringError } = await supabase
      .from('recurring_availability')
      .select(`
        *,
        availability_templates (
          id,
          name,
          time_blocks
        )
      `)
      .eq('stylist_id', stylistId)
      .eq('is_active', true);

    if (recurringError) {
      console.error('Error fetching recurring availability:', recurringError);
      return res.status(500).json({
        error: 'Failed to fetch recurring availability',
        code: 'RECURRING_AVAILABILITY_ERROR'
      });
    }

    // Get existing exceptions for the date range
    const { data: exceptions, error: exceptionsError } = await supabase
      .from('availability_exceptions')
      .select('*')
      .eq('stylist_id', stylistId)
      .gte('date', startDate)
      .lte('date', endDate);

    if (exceptionsError) {
      console.error('Error fetching exceptions:', exceptionsError);
      return res.status(500).json({
        error: 'Failed to fetch exceptions',
        code: 'EXCEPTIONS_ERROR'
      });
    }

    // Get existing availability for the date range
    const { data: existingAvailability, error: existingError } = await supabase
      .from('stylist_availability')
      .select('*')
      .eq('stylist_id', stylistId)
      .gte('date', startDate)
      .lte('date', endDate);

    if (existingError) {
      console.error('Error fetching existing availability:', existingError);
      return res.status(500).json({
        error: 'Failed to fetch existing availability',
        code: 'EXISTING_AVAILABILITY_ERROR'
      });
    }

    // Generate availability for each date in the range
    const start = new Date(startDate);
    const end = new Date(endDate);
    const generatedAvailability = [];
    const errors = [];

    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      const dateString = date.toISOString().split('T')[0];
      const dayOfWeek = date.getDay();

      // Check if there's an exception for this date
      const exception = exceptions?.find(ex => ex.date === dateString);
      
      if (exception) {
        // Apply exception
        if (exception.type === 'unavailable') {
          // Mark entire day as unavailable
          generatedAvailability.push({
            stylist_id: stylistId,
            date: dateString,
            start_time: '00:00',
            end_time: '23:59',
            type: 'unavailable',
            title: 'Unavailable',
            notes: exception.reason || 'Exception: Unavailable',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        } else if (exception.type === 'override' || exception.type === 'additional') {
          // Apply custom time blocks from exception
          const timeBlocks = exception.time_blocks || [];
          for (const block of timeBlocks) {
            generatedAvailability.push({
              stylist_id: stylistId,
              date: dateString,
              start_time: block.startTime,
              end_time: block.endTime,
              type: block.type,
              title: block.title,
              notes: block.notes || exception.reason,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          }
        }
      } else {
        // Apply recurring availability for this day of week
        const dayRecurring = recurringAvailability?.find(ra => ra.day_of_week === dayOfWeek);
        
        if (dayRecurring && dayRecurring.availability_templates) {
          const template = dayRecurring.availability_templates;
          const timeBlocks = template.time_blocks || [];
          
          for (const block of timeBlocks) {
            generatedAvailability.push({
              stylist_id: stylistId,
              date: dateString,
              start_time: block.startTime,
              end_time: block.endTime,
              type: block.type,
              title: block.title,
              notes: block.notes,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          }
        }
      }
    }

    // Remove existing availability for the date range
    if (existingAvailability && existingAvailability.length > 0) {
      const { error: deleteError } = await supabase
        .from('stylist_availability')
        .delete()
        .eq('stylist_id', stylistId)
        .gte('date', startDate)
        .lte('date', endDate);

      if (deleteError) {
        console.error('Error deleting existing availability:', deleteError);
        errors.push('Failed to delete existing availability');
      }
    }

    // Insert new availability
    if (generatedAvailability.length > 0) {
      const { error: insertError } = await supabase
        .from('stylist_availability')
        .insert(generatedAvailability);

      if (insertError) {
        console.error('Error inserting generated availability:', insertError);
        errors.push('Failed to insert generated availability');
      }
    }

    // Return success response
    return res.status(200).json({
      success: true,
      message: 'Availability generated successfully',
      data: {
        stylistId,
        startDate,
        endDate,
        generatedCount: generatedAvailability.length,
        recurringPatterns: recurringAvailability?.length || 0,
        exceptions: exceptions?.length || 0,
        errors: errors.length > 0 ? errors : undefined
      }
    });

  } catch (error) {
    console.error('Error generating availability:', error);
    return res.status(500).json({
      error: 'Internal server error',
      code: 'GENERATION_ERROR',
      details: error.message
    });
  }
};

