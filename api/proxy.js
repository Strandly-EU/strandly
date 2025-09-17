// Serverless function to proxy Directus API requests and handle CORS
// This can be deployed as a serverless function on platforms like Vercel, Netlify, etc.

const DIRECTUS_URL = 'https://kopilot.sliplane.app';
const DIRECTUS_TOKEN = 'roMpGoZoOCwObs13v0SDx1UcjEMsIo3u';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    const { path, ...queryParams } = req.query;
    const apiPath = Array.isArray(path) ? path.join('/') : path || '';
    
    // Build the Directus API URL
    const directusUrl = new URL(`/${apiPath}`, DIRECTUS_URL);
    
    // Add query parameters
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value) {
        directusUrl.searchParams.set(key, value);
      }
    });
    
    // Add the access token
    directusUrl.searchParams.set('access_token', DIRECTUS_TOKEN);

    console.log('Proxying request to:', directusUrl.toString());

    // Make the request to Directus
    const response = await fetch(directusUrl.toString(), {
      method: req.method,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DIRECTUS_TOKEN}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Directus API error:', response.status, errorText);
      return res.status(response.status).json({ error: errorText });
    }

    const data = await response.json();
    res.status(200).json(data);
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
