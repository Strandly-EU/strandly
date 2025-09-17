// Simple API proxy to handle CORS issues in production
// This file will be served as a static file and can be used as a fallback

const DIRECTUS_URL = 'https://kopilot.sliplane.app';
const DIRECTUS_TOKEN = 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u';

// This is a client-side proxy function that can be used as a fallback
// In a real production setup, you'd want this on the server side
async function proxyRequest(endpoint, options = {}) {
  const url = `${DIRECTUS_URL}${endpoint}`;
  const params = new URLSearchParams(options);
  const fullUrl = `${url}?${params.toString()}&access_token=${DIRECTUS_TOKEN}`;
  
  try {
    const response = await fetch(fullUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Proxy request failed:', error);
    throw error;
  }
}

// Export for use in the browser
if (typeof window !== 'undefined') {
  window.directusProxy = proxyRequest;
}
