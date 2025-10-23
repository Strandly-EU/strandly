const fetch = require('node-fetch');

const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_EMAIL = process.env.VITE_DIRECTUS_EMAIL || 'collins@koechcreatives.com';
const DIRECTUS_PASSWORD = process.env.VITE_DIRECTUS_PASSWORD || 'p@55word';

async function setupStylistAvailabilityCollection() {
  try {
    console.log('🔐 Authenticating with Directus...');
    
    // Authenticate with Directus
    const authResponse = await fetch(`${DIRECTUS_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: DIRECTUS_EMAIL,
        password: DIRECTUS_PASSWORD
      })
    });

    if (!authResponse.ok) {
      throw new Error(`Authentication failed: ${authResponse.statusText}`);
    }

    const authData = await authResponse.json();
    const accessToken = authData.data.access_token;
    console.log('✅ Successfully authenticated with Directus');

    console.log('📋 Setting up stylist_availability collection...');

    // Check if collection already exists
    try {
      const existingResponse = await fetch(`${DIRECTUS_URL}/collections/stylist_availability`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        }
      });

      if (existingResponse.ok) {
        console.log('⚠️ Collection stylist_availability already exists');
        return;
      }
    } catch (error) {
      // Collection doesn't exist, continue with creation
      console.log('📝 Creating stylist_availability collection...');
    }

    // Create the collection
    const collectionData = {
      collection: 'stylist_availability',
      meta: {
        collection: 'stylist_availability',
        icon: 'event',
        note: 'Stylist availability and schedule management',
        display_template: '{{title}} - {{date}}',
        hidden: false,
        singleton: false,
        translations: [
          {
            language: 'en-US',
            translation: 'Stylist Availability',
            singular: 'Availability Slot',
            plural: 'Availability Slots'
          }
        ],
        archive_field: null,
        archive_app_filter: true,
        archive_value: null,
        unarchive_value: null,
        sort_field: null,
        accountability: 'all',
        color: '#6B3F1D',
        item_duplication_fields: null,
        sort: 1,
        group: null,
        collapse: 'open'
      },
      schema: {
        name: 'stylist_availability'
      }
    };

    const collectionResponse = await fetch(`${DIRECTUS_URL}/collections`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(collectionData)
    });

    if (!collectionResponse.ok) {
      const errorData = await collectionResponse.json();
      throw new Error(`Failed to create collection: ${JSON.stringify(errorData)}`);
    }

    console.log('✅ Created stylist_availability collection');

    // Create fields
    const fields = [
      {
        field: 'id',
        type: 'integer',
        meta: {
          field: 'id',
          special: ['integer'],
          interface: 'input',
          options: null,
          display: 'raw',
          display_options: null,
          readonly: true,
          hidden: true,
          sort: 1,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'ID'
            }
          ],
          note: 'Primary key',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'id',
          table: 'stylist_availability',
          data_type: 'integer',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: true,
          is_primary_key: true,
          has_auto_increment: true,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'stylist_id',
        type: 'integer',
        meta: {
          field: 'stylist_id',
          special: ['m2a'],
          interface: 'list-m2a',
          options: {
            enableSelect: true,
            enableCreate: false,
            enableRelate: false,
            template: '{{profile.first_name}} {{profile.last_name}}',
            fields: ['id', 'profile.first_name', 'profile.last_name']
          },
          display: 'related-values',
          display_options: {
            template: '{{profile.first_name}} {{profile.last_name}}'
          },
          readonly: false,
          hidden: false,
          sort: 2,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Stylist'
            }
          ],
          note: 'The stylist this availability belongs to',
          conditions: null,
          required: true,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'stylist_id',
          table: 'stylist_availability',
          data_type: 'integer',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: 'stylists',
          foreign_key_column: 'id'
        }
      },
      {
        field: 'date',
        type: 'date',
        meta: {
          field: 'date',
          special: null,
          interface: 'datetime',
          options: {
            includeSeconds: false
          },
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: false,
          hidden: false,
          sort: 3,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Date'
            }
          ],
          note: 'The date for this availability slot',
          conditions: null,
          required: true,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'date',
          table: 'stylist_availability',
          data_type: 'date',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'start_time',
        type: 'time',
        meta: {
          field: 'start_time',
          special: null,
          interface: 'datetime',
          options: {
            includeSeconds: false
          },
          display: 'datetime',
          display_options: {
            relative: false
          },
          readonly: false,
          hidden: false,
          sort: 4,
          width: 'half',
          translations: [
            {
              language: 'en-US',
              translation: 'Start Time'
            }
          ],
          note: 'The start time for this availability slot',
          conditions: null,
          required: true,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'start_time',
          table: 'stylist_availability',
          data_type: 'time',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'end_time',
        type: 'time',
        meta: {
          field: 'end_time',
          special: null,
          interface: 'datetime',
          options: {
            includeSeconds: false
          },
          display: 'datetime',
          display_options: {
            relative: false
          },
          readonly: false,
          hidden: false,
          sort: 5,
          width: 'half',
          translations: [
            {
              language: 'en-US',
              translation: 'End Time'
            }
          ],
          note: 'The end time for this availability slot',
          conditions: null,
          required: true,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'end_time',
          table: 'stylist_availability',
          data_type: 'time',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'type',
        type: 'string',
        meta: {
          field: 'type',
          special: null,
          interface: 'select-dropdown',
          options: {
            choices: [
              {
                text: 'Available',
                value: 'available'
              },
              {
                text: 'Unavailable',
                value: 'unavailable'
              },
              {
                text: 'Break',
                value: 'break'
              }
            ],
            allowOther: false
          },
          display: 'labels',
          display_options: {
            choices: [
              {
                text: 'Available',
                value: 'available',
                foreground: '#FFFFFF',
                background: '#10B981'
              },
              {
                text: 'Unavailable',
                value: 'unavailable',
                foreground: '#FFFFFF',
                background: '#EF4444'
              },
              {
                text: 'Break',
                value: 'break',
                foreground: '#FFFFFF',
                background: '#F59E0B'
              }
            ]
          },
          readonly: false,
          hidden: false,
          sort: 6,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Type'
            }
          ],
          note: 'The type of availability slot',
          conditions: null,
          required: true,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'type',
          table: 'stylist_availability',
          data_type: 'varchar',
          default_value: 'available',
          generation_expression: null,
          max_length: 50,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'title',
        type: 'string',
        meta: {
          field: 'title',
          special: null,
          interface: 'input',
          options: {
            placeholder: 'e.g., Morning Shift, Lunch Break'
          },
          display: 'raw',
          display_options: null,
          readonly: false,
          hidden: false,
          sort: 7,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Title'
            }
          ],
          note: 'Optional title for this availability slot',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'title',
          table: 'stylist_availability',
          data_type: 'varchar',
          default_value: null,
          generation_expression: null,
          max_length: 255,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'notes',
        type: 'text',
        meta: {
          field: 'notes',
          special: null,
          interface: 'textarea',
          options: {
            placeholder: 'Additional notes about this availability slot'
          },
          display: 'raw',
          display_options: null,
          readonly: false,
          hidden: false,
          sort: 8,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Notes'
            }
          ],
          note: 'Optional notes for this availability slot',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'notes',
          table: 'stylist_availability',
          data_type: 'text',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'is_recurring',
        type: 'boolean',
        meta: {
          field: 'is_recurring',
          special: null,
          interface: 'boolean',
          options: {
            label: 'Is Recurring'
          },
          display: 'boolean',
          display_options: null,
          readonly: false,
          hidden: false,
          sort: 9,
          width: 'half',
          translations: [
            {
              language: 'en-US',
              translation: 'Is Recurring'
            }
          ],
          note: 'Whether this availability slot repeats',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'is_recurring',
          table: 'stylist_availability',
          data_type: 'boolean',
          default_value: false,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: false,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'recurring_pattern',
        type: 'string',
        meta: {
          field: 'recurring_pattern',
          special: null,
          interface: 'select-dropdown',
          options: {
            choices: [
              {
                text: 'Daily',
                value: 'daily'
              },
              {
                text: 'Weekly',
                value: 'weekly'
              },
              {
                text: 'Monthly',
                value: 'monthly'
              }
            ],
            allowOther: false
          },
          display: 'labels',
          display_options: {
            choices: [
              {
                text: 'Daily',
                value: 'daily',
                foreground: '#FFFFFF',
                background: '#3B82F6'
              },
              {
                text: 'Weekly',
                value: 'weekly',
                foreground: '#FFFFFF',
                background: '#8B5CF6'
              },
              {
                text: 'Monthly',
                value: 'monthly',
                foreground: '#FFFFFF',
                background: '#EC4899'
              }
            ]
          },
          readonly: false,
          hidden: false,
          sort: 10,
          width: 'half',
          translations: [
            {
              language: 'en-US',
              translation: 'Recurring Pattern'
            }
          ],
          note: 'How often this availability slot repeats',
          conditions: [
            {
              name: 'Show when recurring',
              rule: {
                is_recurring: {
                  _eq: true
                }
              },
              hidden: false,
              options: {}
            }
          ],
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'recurring_pattern',
          table: 'stylist_availability',
          data_type: 'varchar',
          default_value: null,
          generation_expression: null,
          max_length: 50,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'recurring_end_date',
        type: 'date',
        meta: {
          field: 'recurring_end_date',
          special: null,
          interface: 'datetime',
          options: {
            includeSeconds: false
          },
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: false,
          hidden: false,
          sort: 11,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Recurring End Date'
            }
          ],
          note: 'When the recurring availability ends',
          conditions: [
            {
              name: 'Show when recurring',
              rule: {
                is_recurring: {
                  _eq: true
                }
              },
              hidden: false,
              options: {}
            }
          ],
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'recurring_end_date',
          table: 'stylist_availability',
          data_type: 'date',
          default_value: null,
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'created_at',
        type: 'timestamp',
        meta: {
          field: 'created_at',
          special: ['date-created'],
          interface: 'datetime',
          options: {
            includeSeconds: true
          },
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: true,
          hidden: true,
          sort: 12,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Created At'
            }
          ],
          note: 'When this availability slot was created',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'created_at',
          table: 'stylist_availability',
          data_type: 'timestamp',
          default_value: 'CURRENT_TIMESTAMP',
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      },
      {
        field: 'updated_at',
        type: 'timestamp',
        meta: {
          field: 'updated_at',
          special: ['date-updated'],
          interface: 'datetime',
          options: {
            includeSeconds: true
          },
          display: 'datetime',
          display_options: {
            relative: true
          },
          readonly: true,
          hidden: true,
          sort: 13,
          width: 'full',
          translations: [
            {
              language: 'en-US',
              translation: 'Updated At'
            }
          ],
          note: 'When this availability slot was last updated',
          conditions: null,
          required: false,
          group: null,
          validation: null,
          validation_message: null
        },
        schema: {
          name: 'updated_at',
          table: 'stylist_availability',
          data_type: 'timestamp',
          default_value: 'CURRENT_TIMESTAMP',
          generation_expression: null,
          max_length: null,
          numeric_precision: null,
          numeric_scale: null,
          is_generated: false,
          is_nullable: true,
          is_unique: false,
          is_primary_key: false,
          has_auto_increment: false,
          foreign_key_table: null,
          foreign_key_column: null
        }
      }
    ];

    // Create each field
    for (const field of fields) {
      try {
        const fieldResponse = await fetch(`${DIRECTUS_URL}/fields/stylist_availability`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(field)
        });

        if (fieldResponse.ok) {
          console.log(`✅ Created field: ${field.field}`);
        } else {
          const errorData = await fieldResponse.json();
          console.error(`❌ Error creating field ${field.field}:`, errorData);
        }
      } catch (error) {
        console.error(`❌ Error creating field ${field.field}:`, error.message);
      }
    }

    // Set up permissions
    console.log('🔐 Setting up permissions...');

    // Public read permissions for available slots (for client booking)
    const publicReadPermission = {
      collection: 'stylist_availability',
      action: 'read',
      role: null, // Public role
      fields: ['id', 'stylist_id', 'date', 'start_time', 'end_time', 'type', 'title'],
      filter: {
        type: {
          _eq: 'available'
        }
      }
    };

    const publicPermissionResponse = await fetch(`${DIRECTUS_URL}/permissions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(publicReadPermission)
    });

    if (publicPermissionResponse.ok) {
      console.log('✅ Created public read permission for available slots');
    } else {
      console.error('❌ Error creating public read permission');
    }

    // Authenticated user permissions
    const userPermissions = [
      {
        collection: 'stylist_availability',
        action: 'create',
        role: 'authenticated',
        fields: ['*']
      },
      {
        collection: 'stylist_availability',
        action: 'read',
        role: 'authenticated',
        fields: ['*']
      },
      {
        collection: 'stylist_availability',
        action: 'update',
        role: 'authenticated',
        fields: ['*'],
        filter: {
          stylist_id: {
            _eq: '{{$account.user.id}}'
          }
        }
      },
      {
        collection: 'stylist_availability',
        action: 'delete',
        role: 'authenticated',
        fields: ['*'],
        filter: {
          stylist_id: {
            _eq: '{{$account.user.id}}'
          }
        }
      }
    ];

    for (const permission of userPermissions) {
      try {
        const permissionResponse = await fetch(`${DIRECTUS_URL}/permissions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(permission)
        });

        if (permissionResponse.ok) {
          console.log(`✅ Created ${permission.action} permission for ${permission.role}`);
        } else {
          const errorData = await permissionResponse.json();
          console.error(`❌ Error creating ${permission.action} permission:`, errorData);
        }
      } catch (error) {
        console.error(`❌ Error creating ${permission.action} permission:`, error.message);
      }
    }

    console.log('🎉 Successfully set up stylist_availability collection!');
    console.log('');
    console.log('📋 Collection Details:');
    console.log('- Collection: stylist_availability');
    console.log('- Purpose: Manage stylist availability and schedule');
    console.log('- Fields: id, stylist_id, date, start_time, end_time, type, title, notes, is_recurring, recurring_pattern, recurring_end_date, created_at, updated_at');
    console.log('- Permissions: Public read for available slots, authenticated CRUD for stylists');
    console.log('');
    console.log('🚀 You can now use the calendar management system in the stylist dashboard!');

  } catch (error) {
    console.error('❌ Error setting up stylist_availability collection:', error);
    process.exit(1);
  }
}

// Run the setup
setupStylistAvailabilityCollection();

