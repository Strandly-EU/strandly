const fetch = require('node-fetch');

// Environment variables
const DIRECTUS_URL = process.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const DIRECTUS_TOKEN = process.env.VITE_DIRECTUS_TOKEN || 'your-directus-token';

const headers = {
  'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
  'Content-Type': 'application/json',
};

async function createCollection(name, fields, permissions = []) {
  try {
    console.log(`\n📋 Creating collection: ${name}`);
    
    // Create collection
    const collectionResponse = await fetch(`${DIRECTUS_URL}/collections`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        collection: name,
        meta: {
          collection: name,
          icon: 'schedule',
          note: `Advanced availability management for ${name}`,
          display_template: '{{name}}',
          hidden: false,
          singleton: false,
          translations: []
        },
        schema: {
          name: name
        }
      })
    });

    if (collectionResponse.ok) {
      console.log(`✅ Collection ${name} created successfully`);
    } else {
      const error = await collectionResponse.text();
      if (error.includes('already exists')) {
        console.log(`⚠️  Collection ${name} already exists`);
      } else {
        console.log(`❌ Error creating collection ${name}:`, error);
        return false;
      }
    }

    // Create fields
    for (const field of fields) {
      try {
        const fieldResponse = await fetch(`${DIRECTUS_URL}/fields/${name}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(field)
        });

        if (fieldResponse.ok) {
          console.log(`  ✅ Field ${field.field} created`);
        } else {
          const fieldError = await fieldResponse.text();
          if (fieldError.includes('already exists')) {
            console.log(`  ⚠️  Field ${field.field} already exists`);
          } else {
            console.log(`  ❌ Error creating field ${field.field}:`, fieldError);
          }
        }
      } catch (fieldErr) {
        console.log(`  ❌ Error creating field ${field.field}:`, fieldErr.message);
      }
    }

    // Create permissions
    for (const permission of permissions) {
      try {
        const permResponse = await fetch(`${DIRECTUS_URL}/permissions`, {
          method: 'POST',
          headers,
          body: JSON.stringify(permission)
        });

        if (permResponse.ok) {
          console.log(`  ✅ Permission ${permission.role} ${permission.action} created`);
        } else {
          const permError = await permResponse.text();
          console.log(`  ⚠️  Permission ${permission.role} ${permission.action}:`, permError);
        }
      } catch (permErr) {
        console.log(`  ❌ Error creating permission:`, permErr.message);
      }
    }

    return true;
  } catch (error) {
    console.log(`❌ Error creating collection ${name}:`, error.message);
    return false;
  }
}

async function setupAdvancedAvailability() {
  console.log('🚀 Setting up Advanced Availability Management Collections...\n');

  // 1. Availability Templates Collection
  await createCollection('availability_templates', [
    {
      field: 'id',
      type: 'integer',
      meta: {
        hidden: true,
        readonly: true,
        interface: 'input',
        special: ['auto-increment']
      },
      schema: {
        is_primary_key: true,
        has_auto_increment: true
      }
    },
    {
      field: 'stylist_id',
      type: 'integer',
      meta: {
        interface: 'select-dropdown-m2o',
        display: 'related',
        special: ['m2o'],
        width: 'full'
      },
      schema: {
        is_nullable: false,
        foreign_key_table: 'stylists',
        foreign_key_column: 'id'
      }
    },
    {
      field: 'name',
      type: 'string',
      meta: {
        interface: 'input',
        width: 'full',
        required: true
      },
      schema: {
        is_nullable: false,
        max_length: 255
      }
    },
    {
      field: 'description',
      type: 'text',
      meta: {
        interface: 'textarea',
        width: 'full'
      }
    },
    {
      field: 'pattern',
      type: 'string',
      meta: {
        interface: 'select-dropdown',
        width: 'half',
        options: {
          choices: [
            { text: 'Weekly', value: 'weekly' },
            { text: 'Daily', value: 'daily' },
            { text: 'Custom', value: 'custom' }
          ]
        }
      },
      schema: {
        is_nullable: false,
        default_value: 'weekly'
      }
    },
    {
      field: 'time_blocks',
      type: 'json',
      meta: {
        interface: 'list',
        width: 'full',
        display: 'related',
        special: ['cast-json']
      }
    },
    {
      field: 'is_default',
      type: 'boolean',
      meta: {
        interface: 'boolean',
        width: 'half'
      },
      schema: {
        is_nullable: false,
        default_value: false
      }
    },
    {
      field: 'created_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-created']
      },
      schema: {
        is_nullable: true
      }
    },
    {
      field: 'updated_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-updated']
      },
      schema: {
        is_nullable: true
      }
    }
  ], [
    {
      collection: 'availability_templates',
      role: 'public',
      action: 'read',
      permissions: {},
      validation: {}
    },
    {
      collection: 'availability_templates',
      role: 'authenticated',
      action: 'create',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'availability_templates',
      role: 'authenticated',
      action: 'update',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'availability_templates',
      role: 'authenticated',
      action: 'delete',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    }
  ]);

  // 2. Recurring Availability Collection
  await createCollection('recurring_availability', [
    {
      field: 'id',
      type: 'integer',
      meta: {
        hidden: true,
        readonly: true,
        interface: 'input',
        special: ['auto-increment']
      },
      schema: {
        is_primary_key: true,
        has_auto_increment: true
      }
    },
    {
      field: 'stylist_id',
      type: 'integer',
      meta: {
        interface: 'select-dropdown-m2o',
        display: 'related',
        special: ['m2o'],
        width: 'full'
      },
      schema: {
        is_nullable: false,
        foreign_key_table: 'stylists',
        foreign_key_column: 'id'
      }
    },
    {
      field: 'template_id',
      type: 'integer',
      meta: {
        interface: 'select-dropdown-m2o',
        display: 'related',
        special: ['m2o'],
        width: 'full'
      },
      schema: {
        is_nullable: false,
        foreign_key_table: 'availability_templates',
        foreign_key_column: 'id'
      }
    },
    {
      field: 'day_of_week',
      type: 'integer',
      meta: {
        interface: 'select-dropdown',
        width: 'half',
        options: {
          choices: [
            { text: 'Sunday', value: 0 },
            { text: 'Monday', value: 1 },
            { text: 'Tuesday', value: 2 },
            { text: 'Wednesday', value: 3 },
            { text: 'Thursday', value: 4 },
            { text: 'Friday', value: 5 },
            { text: 'Saturday', value: 6 }
          ]
        }
      },
      schema: {
        is_nullable: false
      }
    },
    {
      field: 'start_date',
      type: 'date',
      meta: {
        interface: 'datetime',
        width: 'half'
      },
      schema: {
        is_nullable: false
      }
    },
    {
      field: 'end_date',
      type: 'date',
      meta: {
        interface: 'datetime',
        width: 'half'
      }
    },
    {
      field: 'is_active',
      type: 'boolean',
      meta: {
        interface: 'boolean',
        width: 'half'
      },
      schema: {
        is_nullable: false,
        default_value: true
      }
    },
    {
      field: 'created_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-created']
      },
      schema: {
        is_nullable: true
      }
    },
    {
      field: 'updated_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-updated']
      },
      schema: {
        is_nullable: true
      }
    }
  ], [
    {
      collection: 'recurring_availability',
      role: 'public',
      action: 'read',
      permissions: {},
      validation: {}
    },
    {
      collection: 'recurring_availability',
      role: 'authenticated',
      action: 'create',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'recurring_availability',
      role: 'authenticated',
      action: 'update',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'recurring_availability',
      role: 'authenticated',
      action: 'delete',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    }
  ]);

  // 3. Availability Exceptions Collection
  await createCollection('availability_exceptions', [
    {
      field: 'id',
      type: 'integer',
      meta: {
        hidden: true,
        readonly: true,
        interface: 'input',
        special: ['auto-increment']
      },
      schema: {
        is_primary_key: true,
        has_auto_increment: true
      }
    },
    {
      field: 'stylist_id',
      type: 'integer',
      meta: {
        interface: 'select-dropdown-m2o',
        display: 'related',
        special: ['m2o'],
        width: 'full'
      },
      schema: {
        is_nullable: false,
        foreign_key_table: 'stylists',
        foreign_key_column: 'id'
      }
    },
    {
      field: 'date',
      type: 'date',
      meta: {
        interface: 'datetime',
        width: 'half'
      },
      schema: {
        is_nullable: false
      }
    },
    {
      field: 'type',
      type: 'string',
      meta: {
        interface: 'select-dropdown',
        width: 'half',
        options: {
          choices: [
            { text: 'Override', value: 'override' },
            { text: 'Unavailable', value: 'unavailable' },
            { text: 'Additional', value: 'additional' }
          ]
        }
      },
      schema: {
        is_nullable: false,
        default_value: 'override'
      }
    },
    {
      field: 'time_blocks',
      type: 'json',
      meta: {
        interface: 'list',
        width: 'full',
        display: 'related',
        special: ['cast-json']
      }
    },
    {
      field: 'reason',
      type: 'string',
      meta: {
        interface: 'input',
        width: 'full'
      },
      schema: {
        max_length: 255
      }
    },
    {
      field: 'created_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-created']
      },
      schema: {
        is_nullable: true
      }
    },
    {
      field: 'updated_at',
      type: 'timestamp',
      meta: {
        interface: 'datetime',
        readonly: true,
        special: ['date-updated']
      },
      schema: {
        is_nullable: true
      }
    }
  ], [
    {
      collection: 'availability_exceptions',
      role: 'public',
      action: 'read',
      permissions: {},
      validation: {}
    },
    {
      collection: 'availability_exceptions',
      role: 'authenticated',
      action: 'create',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'availability_exceptions',
      role: 'authenticated',
      action: 'update',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    },
    {
      collection: 'availability_exceptions',
      role: 'authenticated',
      action: 'delete',
      permissions: {
        stylist_id: { _eq: '$CURRENT_USER.stylist_id' }
      },
      validation: {}
    }
  ]);

  console.log('\n🎉 Advanced Availability Management setup complete!');
  console.log('\n📋 Collections created:');
  console.log('  - availability_templates: Store reusable availability patterns');
  console.log('  - recurring_availability: Apply templates to specific days');
  console.log('  - availability_exceptions: Override regular schedule for specific dates');
  console.log('\n✨ Features:');
  console.log('  - Template-based scheduling');
  console.log('  - Recurring patterns');
  console.log('  - Exception handling');
  console.log('  - Flexible time blocks');
  console.log('  - Buffer time management');
}

// Run the setup
setupAdvancedAvailability().catch(console.error);

