#!/usr/bin/env node

/**
 * Update Bookings Collection Schema for Google Calendar Integration
 * 
 * This script adds the missing fields needed for the booking system
 * and Google Calendar integration to the existing bookings collection.
 */

const { createDirectus, rest, createField, createRelation } = require('@directus/sdk');

const directus = createDirectus(process.env.DIRECTUS_URL || 'https://strandly.onrender.com')
  .with(rest());

const token = process.env.DIRECTUS_TOKEN;

if (!token) {
  console.error('❌ DIRECTUS_TOKEN environment variable is required');
  process.exit(1);
}

async function updateBookingsSchema() {
  try {
    console.log('🚀 Updating bookings collection schema...');

    // Set the token for authentication
    directus.setToken(token);

    // 1. Add missing fields to the bookings collection
    console.log('📋 Adding missing fields to bookings collection...');

    const fieldsToAdd = [
      // Stylist relationship
      {
        field: 'stylist_id',
        type: 'integer',
        meta: {
          interface: 'select-dropdown-m2o',
          special: ['m2o'],
          display: 'related-values',
          display_options: {
            template: '{{first_name}} {{last_name}}'
          },
          sort: 12,
          width: 'half',
          required: true,
          note: 'The stylist for this booking'
        },
        schema: {
          is_nullable: false,
          foreign_key_schema: 'public',
          foreign_key_table: 'stylists',
          foreign_key_column: 'id'
        }
      },
      // Appointment date
      {
        field: 'appointment_date',
        type: 'date',
        meta: {
          interface: 'datetime',
          display: 'date',
          display_options: {
            relative: false
          },
          sort: 13,
          width: 'half',
          required: true,
          note: 'Date of the appointment'
        },
        schema: {
          is_nullable: false
        }
      },
      // Appointment time
      {
        field: 'appointment_time',
        type: 'time',
        meta: {
          interface: 'datetime',
          display: 'time',
          sort: 14,
          width: 'half',
          required: true,
          note: 'Time of the appointment'
        },
        schema: {
          is_nullable: false
        }
      },
      // End time
      {
        field: 'end_time',
        type: 'time',
        meta: {
          interface: 'datetime',
          display: 'time',
          sort: 15,
          width: 'half',
          note: 'End time of the appointment'
        },
        schema: {
          is_nullable: true
        }
      },
      // Services (JSON array)
      {
        field: 'services',
        type: 'json',
        meta: {
          interface: 'list',
          display: 'raw',
          sort: 16,
          width: 'full',
          required: true,
          note: 'Array of selected services with pricing and duration'
        },
        schema: {
          is_nullable: false
        }
      },
      // Discount amount
      {
        field: 'discount_amount',
        type: 'decimal',
        meta: {
          interface: 'input',
          display: 'raw',
          sort: 17,
          width: 'half',
          note: 'Applied discount amount'
        },
        schema: {
          is_nullable: true,
          numeric_precision: 10,
          numeric_scale: 2
        }
      },
      // Promo code
      {
        field: 'promo_code',
        type: 'string',
        meta: {
          interface: 'input',
          display: 'raw',
          sort: 18,
          width: 'half',
          note: 'Promo code used'
        },
        schema: {
          is_nullable: true,
          max_length: 50
        }
      },
      // Status
      {
        field: 'status',
        type: 'string',
        meta: {
          interface: 'select-dropdown',
          display: 'labels',
          display_options: {
            choices: [
              {
                text: 'Pending',
                value: 'pending',
                foreground: '#FFFFFF',
                background: '#FFA500'
              },
              {
                text: 'Confirmed',
                value: 'confirmed',
                foreground: '#FFFFFF',
                background: '#4CAF50'
              },
              {
                text: 'Cancelled',
                value: 'cancelled',
                foreground: '#FFFFFF',
                background: '#F44336'
              },
              {
                text: 'Completed',
                value: 'completed',
                foreground: '#FFFFFF',
                background: '#2196F3'
              }
            ]
          },
          sort: 19,
          width: 'half',
          required: true,
          note: 'Current status of the booking'
        },
        schema: {
          is_nullable: false,
          default_value: 'pending',
          max_length: 20
        }
      },
      // Notes
      {
        field: 'notes',
        type: 'text',
        meta: {
          interface: 'input-multiline',
          display: 'raw',
          sort: 20,
          width: 'full',
          note: 'Additional notes for the appointment'
        },
        schema: {
          is_nullable: true
        }
      },
      // Payment method
      {
        field: 'payment_method',
        type: 'string',
        meta: {
          interface: 'select-dropdown',
          display: 'raw',
          display_options: {
            choices: [
              { text: 'Credit Card', value: 'card' },
              { text: 'PayPal', value: 'paypal' },
              { text: 'Bank Transfer', value: 'bank_transfer' },
              { text: 'Cash', value: 'cash' }
            ]
          },
          sort: 21,
          width: 'half',
          note: 'Payment method used'
        },
        schema: {
          is_nullable: true,
          max_length: 20
        }
      },
      // Google Calendar Event ID
      {
        field: 'google_calendar_event_id',
        type: 'string',
        meta: {
          interface: 'input',
          display: 'raw',
          sort: 22,
          width: 'half',
          note: 'Google Calendar event ID for this booking'
        },
        schema: {
          is_nullable: true,
          max_length: 255
        }
      },
      // Calendar integration status
      {
        field: 'calendar_integration_status',
        type: 'string',
        meta: {
          interface: 'select-dropdown',
          display: 'labels',
          display_options: {
            choices: [
              {
                text: 'Not Created',
                value: 'not_created',
                foreground: '#FFFFFF',
                background: '#9E9E9E'
              },
              {
                text: 'Created',
                value: 'created',
                foreground: '#FFFFFF',
                background: '#4CAF50'
              },
              {
                text: 'Failed',
                value: 'failed',
                foreground: '#FFFFFF',
                background: '#F44336'
              },
              {
                text: 'Updated',
                value: 'updated',
                foreground: '#FFFFFF',
                background: '#2196F3'
              }
            ]
          },
          sort: 23,
          width: 'half',
          note: 'Status of calendar integration'
        },
        schema: {
          is_nullable: true,
          default_value: 'not_created',
          max_length: 20
        }
      },
      // Calendar integration error
      {
        field: 'calendar_integration_error',
        type: 'text',
        meta: {
          interface: 'input-multiline',
          display: 'raw',
          sort: 24,
          width: 'full',
          note: 'Error message if calendar integration failed'
        },
        schema: {
          is_nullable: true
        }
      }
    ];

    // Add each field
    for (const field of fieldsToAdd) {
      try {
        await directus.request(
          createField('bookings', field)
        );
        console.log(`✅ Added field: ${field.field}`);
      } catch (error) {
        if (error.message.includes('already exists')) {
          console.log(`⚠️  Field ${field.field} already exists, skipping...`);
        } else {
          console.error(`❌ Error adding field ${field.field}:`, error.message);
        }
      }
    }

    // 2. Create relationships
    console.log('🔗 Creating relationships...');

    try {
      // Stylist relationship
      await directus.request(
        createRelation({
          collection: 'bookings',
          field: 'stylist_id',
          related_collection: 'stylists',
          schema: {
            on_delete: 'RESTRICT'
          },
          meta: {
            one_field: 'bookings',
            sort_field: null
          }
        })
      );
      console.log('✅ Created stylist relationship');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('⚠️  Stylist relationship already exists, skipping...');
      } else {
        console.error('❌ Error creating stylist relationship:', error.message);
      }
    }

    // 3. Update collection metadata
    console.log('📝 Updating collection metadata...');

    // Note: Collection metadata updates would typically be done through the Directus admin interface
    // or through the collections API, but that's beyond the scope of this script

    console.log('🎉 Bookings collection schema update complete!');
    console.log('');
    console.log('📋 Added Fields:');
    console.log('   - stylist_id (relationship to stylists)');
    console.log('   - appointment_date (date of appointment)');
    console.log('   - appointment_time (time of appointment)');
    console.log('   - end_time (end time of appointment)');
    console.log('   - services (JSON array of services)');
    console.log('   - discount_amount (applied discount)');
    console.log('   - promo_code (promo code used)');
    console.log('   - status (booking status)');
    console.log('   - notes (additional notes)');
    console.log('   - payment_method (payment method)');
    console.log('   - google_calendar_event_id (Google Calendar event ID)');
    console.log('   - calendar_integration_status (integration status)');
    console.log('   - calendar_integration_error (error message)');
    console.log('');
    console.log('🔧 Next Steps:');
    console.log('   1. Update your API to use the new field names');
    console.log('   2. Set up Google Calendar API credentials');
    console.log('   3. Implement calendar integration service');
    console.log('   4. Test the complete booking flow');

  } catch (error) {
    console.error('❌ Error updating bookings schema:', error);
    process.exit(1);
  }
}

// Run the update
updateBookingsSchema();

