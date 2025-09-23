# Strandly PWA - Render Deployment Guide

## 🚀 Deployment Steps

### 1. Prepare for Deployment

The app is now configured for Render deployment with the following files:
- `render.yaml` - Render configuration
- `server.cjs` - Production server
- `Dockerfile.prod` - Production Dockerfile
- `.dockerignore` - Docker ignore file

### 2. Environment Variables

Set these environment variables in your Render dashboard:

```
NODE_ENV=production
VITE_DIRECTUS_URL=https://strandly.onrender.com
VITE_DIRECTUS_TOKEN=roMpGoZoOCwObs13v0SDx1UcjEMsIo3u
VITE_GOOGLE_MAPS_API_KEY=AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4
```

### 3. Render Configuration

#### Option A: Using render.yaml (Recommended)
1. Connect your GitHub repository to Render
2. Render will automatically detect the `render.yaml` file
3. The service will be configured automatically

#### Option B: Manual Configuration
1. **Service Type**: Web Service
2. **Environment**: Node
3. **Build Command**: `npm install && npm run build`
4. **Start Command**: `npm start`
5. **Node Version**: 20.x

### 4. Build Optimization

The app includes:
- ✅ Production server with Express
- ✅ Static file serving
- ✅ API proxy to Directus
- ✅ CORS configuration
- ✅ Security headers
- ✅ React Router support

### 5. Google Maps Configuration

**Important**: The Google Maps API key needs to be configured in Google Cloud Console:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable "Maps JavaScript API"
3. Set up domain restrictions for your Render domain
4. Add billing information (required for production)

### 6. Testing Production Build

Test the production build locally:

```bash
# Build the app
npm run build

# Start production server
npm start
```

### 7. Deployment Checklist

- [ ] Environment variables set in Render
- [ ] Google Maps API key configured
- [ ] Directus backend accessible
- [ ] Build command working
- [ ] Health check endpoint responding

### 8. Post-Deployment

After deployment:
1. Test all functionality
2. Verify maps are working
3. Check API endpoints
4. Test authentication flow

## 🔧 Troubleshooting

### Common Issues:

1. **Build Failures**: Check Node.js version (20.x required)
2. **API Errors**: Verify Directus URL and token
3. **Map Errors**: Configure Google Maps API key
4. **CORS Issues**: Check server.cjs CORS configuration

### Logs:
Check Render logs for detailed error information.

## 📝 Notes

- The app uses a custom Express server for production
- Static files are served from the `dist` directory
- API requests are proxied to Directus
- React Router is handled server-side
