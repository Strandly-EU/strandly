# Directus CORS Configuration Fix

## Problem
The PWA deployed at `https://strandly-app.onrender.com` cannot access the Directus API at `https://strandly.onrender.com` due to CORS restrictions.

## Solution 1: Update Directus CORS Settings

### Option A: Via Directus Admin Panel
1. Go to your Directus admin panel at `https://strandly.onrender.com/admin`
2. Navigate to Settings > Security
3. Find the "CORS" section
4. Add the following origins to the allowed list:
   - `https://strandly-app.onrender.com`
   - `http://localhost:8081` (for local development)
   - `http://localhost:3000` (for local development)

### Option B: Via Environment Variables
Add these environment variables to your Directus deployment:

```bash
CORS_ENABLED=true
CORS_ORIGIN=true
CORS_ORIGIN_ALLOW_LIST=https://strandly-app.onrender.com,http://localhost:8081,http://localhost:3000
CORS_CREDENTIALS=true
```

### Option C: Via Directus Configuration File
If you have access to the Directus configuration file, add:

```javascript
{
  "cors": {
    "enabled": true,
    "origin": true,
    "originAllowList": [
      "https://strandly-app.onrender.com",
      "http://localhost:8081",
      "http://localhost:3000"
    ],
    "credentials": true
  }
}
```

## Solution 2: Use Proxy in Production

If you can't modify the Directus CORS settings, you can set up a proxy server or use a service like Cloudflare Workers to proxy the requests.

## Solution 3: Fallback Data (Temporary)

The PWA has been updated to show fallback data when the API is unavailable, so users can still see content while the CORS issue is resolved.

## Testing

After updating CORS settings:
1. Clear your browser cache
2. Refresh the PWA
3. Check the browser console for CORS errors
4. Verify that stylist data loads properly







