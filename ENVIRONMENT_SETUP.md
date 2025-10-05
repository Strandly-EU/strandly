# Environment Setup Guide

## Required Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```bash
# Directus Configuration
VITE_DIRECTUS_URL=https://strandly.onrender.com
VITE_DIRECTUS_TOKEN=BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_

# Google Maps API Key
VITE_GOOGLE_MAPS_API_KEY=AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4

# Clerk Authentication (if using)
# VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key_here
```

## Development vs Production

### Development Mode
- Uses proxy configuration in `vite.config.ts`
- Directus requests are proxied through `/api` to `https://strandly.onrender.com`
- Google Maps API key should be set in environment variables

### Production Mode
- Uses direct connection to Directus URL
- All environment variables must be properly configured
- Google Maps API key must be set

## Troubleshooting

### Directus Connection Issues
- Ensure `VITE_DIRECTUS_URL` is set correctly
- Check that the Directus server is accessible
- Verify the token has proper permissions

### Google Maps Issues
- Ensure `VITE_GOOGLE_MAPS_API_KEY` is set
- Check that the API key has proper permissions
- Verify the key is not restricted by domain/IP

### Common Errors
- "Invalid URL" error: Check that Directus URL is properly formatted
- "API key not found": Ensure Google Maps API key is set in environment variables
- CORS errors: Check Directus CORS configuration

