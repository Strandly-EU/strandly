#!/usr/bin/env node

/**
 * Setup Appointments Collection in Directus
 * 
 * This script creates the appointments collection in Directus with all necessary fields
 * for the booking system to work properly.
 */

const { createDirectus, rest, createCollection, createField, createRelation } = require('@directus/sdk');

const directus = createDirectus(process.env.DIRECTUS_URL || 'https://strandly.onrender.com')
  .with(rest());

const token = process.env.DIRECTUS_TOKEN;

if (!token) {
  console.error('❌ DIRECTUS_TOKEN environment variable is required');
  process.exit(1);
}

async function setupAppointmentsCollection() {
  try {
    console.log('🚀 Setting up appointments collection...');

    // Set the token for authentication
    directus.setToken(token);

    // 1. Create the appointments collection
    console.log('📋 Creating appointments collection...');
    
    const appointmentsCollection = await directus.request(
      createCollection({
        collection: 'appointments',
        meta: {
          collection: 'appointments',
          icon: 'event',
          note: 'Hair styling appointments and bookings',
          display_template: '{{stylists.first_name}} {{stylists.last_name}} - {{appointment_date}} {{appointment_time}}',
          hidden: false,
          singleton: false,
          accountability: 'all',
          sort_field: 'appointment_date',
          archive_app_filter: true,
          archive_field: 'status',
          archive_value: 'cancelled',
          unarchive_value: 'confirmed',
          versioning: false,
          sort: 10,
          group: null,
          collapse: 'open'
        },
        schema: {
          name: 'appointments'
        }
      })
    );

    console.log('✅ Appointments collection created');

    // 2. Create fields for the appointments collection
    console.log('🔧 Creating appointment fields...');

    const fields = [
      // Primary key
      {
        field: 'id',
        type: 'integer',
        meta: {
          interface: 'input',
          special: ['integer'],
          readonly: true,
          hidden: true,
          sort: 1
        },
        schema: {
          is_primary_key: true,
          has_auto_increment: true,
          is_nullable: false
        }
      },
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
          sort: 2,
          width: 'half',
          required: true
        },
        schema: {
          is_nullable: false,
          foreign_key_schema: 'public',
          foreign_key_table: 'stylists',
          foreign_key_column: 'id'
        }
      },
      // User relationship
      {
        field: 'user_id',
        type: 'integer',
        meta: {
          interface: 'select-dropdown-m2o',
          special: ['m2o'],
          display: 'related-values',
          display_options: {
            template: '{{first_name}} {{last_name}}'
          },
          sort: 3,
          width: 'half',
          required: true
        },
        schema: {
          is_nullable: false,
          foreign_key_schema: 'public',
          foreign_key_table: 'directus_users',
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
          sort: 4,
          width: 'half',
          required: true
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
          sort: 5,
          width: 'half',
          required: true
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
          sort: 6,
          width: 'half'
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
          sort: 7,
          width: 'full',
          required: true,
          note: 'Array of selected services with pricing and duration'
        },
        schema: {
          is_nullable: false
        }
      },
      // Total amount
      {
        field: 'total_amount',
        type: 'decimal',
        meta: {
          interface: 'input',
          display: 'raw',
          sort: 8,
          width: 'half',
          required: true,
          note: 'Total cost of the appointment'
        },
        schema: {
          is_nullable: false,
          numeric_precision: 10,
          numeric_scale: 2
        }
      },
      // Discount amount
      {
        field: 'discount_amount',
        type: 'decimal',
        meta: {
          interface: 'input',
          display: 'raw',
          sort: 9,
          width: 'half'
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
          sort: 10,
          width: 'half'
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
          sort: 11,
          width: 'half',
          required: true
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
          sort: 12,
          width: 'full'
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
          sort: 13,
          width: 'half'
        },
        schema: {
          is_nullable: true,
          max_length: 20
        }
      },
      // System fields
      {
        field: 'created_at',
        type: 'timestamp',
        meta: {
          interface: 'datetime',
          special: ['date-created'],
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: true,
          hidden: true,
          sort: 14,
          width: 'half'
        },
        schema: {
          is_nullable: false
        }
      },
      {
        field: 'updated_at',
        type: 'timestamp',
        meta: {
          interface: 'datetime',
          special: ['date-updated'],
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: true,
          hidden: true,
          sort: 15,
          width: 'half'
        },
        schema: {
          is_nullable: false
        }
      }
    ];

    // Create each field
    for (const field of fields) {
      await directus.request(
        createField('appointments', field)
      );
      console.log(`✅ Created field: ${field.field}`);
    }

    // 3. Create relationships
    console.log('🔗 Creating relationships...');

    // Stylist relationship
    await directus.request(
      createRelation({
        collection: 'appointments',
        field: 'stylist_id',
        related_collection: 'stylists',
        schema: {
          on_delete: 'RESTRICT'
        },
        meta: {
          one_field: 'appointments',
          sort_field: null
        }
      })
    );

    // User relationship
    await directus.request(
      createRelation({
        collection: 'appointments',
        field: 'user_id',
        related_collection: 'directus_users',
        schema: {
          on_delete: 'RESTRICT'
        },
        meta: {
          one_field: 'appointments',
          sort_field: null
        }
      })
    );

    console.log('✅ Relationships created');

    // 4. Set up permissions
    console.log('🔐 Setting up permissions...');

    // Note: Permissions would typically be set up through the Directus admin interface
    // or through the permissions API, but that's beyond the scope of this script

    console.log('🎉 Appointments collection setup complete!');
    console.log('');
    console.log('📋 Collection Details:');
    console.log('   - Collection: appointments');
    console.log('   - Primary Key: id (auto-increment)');
    console.log('   - Relationships: stylists, directus_users');
    console.log('   - Status: pending, confirmed, cancelled, completed');
    console.log('');
    console.log('🔧 Next Steps:');
    console.log('   1. Set up permissions in Directus admin');
    console.log('   2. Test the booking API endpoints');
    console.log('   3. Update frontend to use new booking system');

  } catch (error) {
    console.error('❌ Error setting up appointments collection:', error);
    process.exit(1);
  }
}

// Run the setup
setupAppointmentsCollection();

