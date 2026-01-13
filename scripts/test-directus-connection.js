const DIRECTUS_URL = 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = 'TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b';

async function testConnection() {
  try {
    console.log(`Testing connection to ${DIRECTUS_URL}...`);
    const response = await fetch(`${DIRECTUS_URL}/users/me`, {
      headers: {
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });
    
    console.log('Response status:', response.status);
    const data = await response.json();
    
    if (response.ok) {
      console.log('Connection successful!');
      console.log('User ID:', data.data.id);
      console.log('User Email:', data.data.email);
    } else {
      console.log('Connection failed.');
      console.log('Error:', JSON.stringify(data, null, 2));
    }
  } catch (error) {
    console.error('Connection error:', error);
  }
}

testConnection();
