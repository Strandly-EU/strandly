const DIRECTUS_URL = 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = 'TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b';
const COLLECTION = 'stylist_profiles';

const fieldsToAdd = [
  {
    field: 'location_postal_code',
    type: 'string',
    meta: {
      interface: 'input',
      readonly: false,
      hidden: false,
      width: 'half',
      note: 'Primary postal code of the stylist location'
    },
    schema: {
      is_nullable: true
    }
  },
  {
    field: 'service_postal_codes',
    type: 'json',
    meta: {
      interface: 'tags',
      readonly: false,
      hidden: false,
      width: 'full',
      note: 'List of postal codes where the stylist offers services'
    },
    schema: {
      is_nullable: true
    }
  },
  {
    field: 'service_radius_km',
    type: 'integer',
    meta: {
      interface: 'input',
      readonly: false,
      hidden: false,
      width: 'half',
      note: 'Service radius in kilometers'
    },
    schema: {
      is_nullable: true
    }
  }
];

async function addField(fieldConfig) {
  console.log(`Adding field ${fieldConfig.field}...`);
  try {
    const response = await fetch(`${DIRECTUS_URL}/fields/${COLLECTION}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(fieldConfig)
    });

    if (response.ok) {
      console.log(`✅ Successfully added field: ${fieldConfig.field}`);
      return true;
    } else {
      const errorData = await response.json();
      // Check if error is because field already exists
      if (errorData.errors && errorData.errors[0].code === 'FIELD_ALREADY_EXISTS') {
        console.log(`⚠️ Field ${fieldConfig.field} already exists.`);
        return true; 
      }
      
      console.error(`❌ Failed to add field ${fieldConfig.field}:`, JSON.stringify(errorData, null, 2));
      return false;
    }
  } catch (error) {
    console.error(`❌ Error adding field ${fieldConfig.field}:`, error.message);
    return false;
  }
}

async function main() {
  console.log(`Starting to add fields to ${COLLECTION}...`);
  
  for (const field of fieldsToAdd) {
    await addField(field);
  }
  
  console.log('Done!');
}

main();
