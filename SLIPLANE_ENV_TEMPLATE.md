# Sliplane Environment Variables Configuration

This document lists all environment variables needed for Sliplane deployment.

## ✅ Required Environment Variables

Set these in your Sliplane dashboard at: **Settings → Environment Variables**

### 🔐 Clerk Authentication (Production)
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
```
**Status**: ✅ Configured in `sliplane.json`
**Where to get**: https://dashboard.clerk.com → Your Production App → API Keys

### 📡 Directus API
```env
VITE_DIRECTUS_URL=https://api.strandlyeu.com
```
**Status**: ✅ Configured in `sliplane.json`
**Description**: Your Directus CMS API URL

```env
VITE_DIRECTUS_TOKEN=your_directus_token_here
```
**Status**: ⚠️ **NEEDS TO BE SET IN SLIPLANE DASHBOARD**
**Where to get**: Your Directus admin panel → Settings → Access Tokens
**Note**: Create a static token with read/write permissions for production

### 🗺️ Google Maps API
```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```
**Status**: ⚠️ **NEEDS TO BE SET IN SLIPLANE DASHBOARD**
**Where to get**: 
1. Go to https://console.cloud.google.com
2. Create or select a project
3. Enable "Maps JavaScript API" and "Places API"
4. Create credentials → API Key
5. Restrict the key to your production domain

### 📅 Google Calendar (Optional)
```env
VITE_GOOGLE_CLIENT_ID=your_google_client_id
```
**Status**: ⚠️ Optional - only if using Google Calendar integration
**Where to get**: Google Cloud Console → APIs & Services → Credentials

### 🔔 Clerk Webhooks (Optional - if using webhooks)
```env
CLERK_WEBHOOK_SECRET=whsec_...
```
**Status**: ⚠️ Required for webhook handler (separate backend service)
**Where to get**: Clerk Dashboard → Webhooks → Webhook Signing Secret
**Note**: This is for the webhook handler backend, NOT for Sliplane frontend
**See**: [WEBHOOK_SETUP_SUMMARY.md](./WEBHOOK_SETUP_SUMMARY.md) for webhook setup

```env
CLERK_SECRET_KEY=sk_live_...
```
**Status**: ⚠️ Optional - only for server-side Clerk operations
**Where to get**: Clerk Dashboard → API Keys → Secret Key

## 📝 How to Set Environment Variables in Sliplane

1. **Go to Sliplane Dashboard**
   - Navigate to your project: https://sliplane.io
   - Select your "strandly-pwa" project

2. **Open Environment Variables**
   - Go to **Settings** → **Environment Variables**
   - Click **Add Environment Variable**

3. **Add Each Variable**
   - For each variable above that says "NEEDS TO BE SET":
     - **Key**: The variable name (e.g., `VITE_DIRECTUS_TOKEN`)
     - **Value**: The actual secret value
     - Click **Save**

4. **Important Notes**
   - Variables starting with `VITE_` are exposed to the client-side code
   - Never commit actual secrets to Git
   - The `sliplane.json` file has safe defaults but you should override secrets in the dashboard

## 🔒 Security Best Practices

1. **Static Token vs Secret Key**
   - Use Directus Static Token for frontend (read-only if possible)
   - Consider using a backend proxy for write operations

2. **API Key Restrictions**
   - Restrict Google Maps API key to your production domain
   - Enable only necessary APIs (Maps JavaScript API, Places API)

3. **Environment Separation**
   - Use different keys for development, staging, and production
   - Don't share keys between environments

## ✅ Quick Setup Checklist

- [ ] Clerk publishable key set (already in sliplane.json)
- [ ] Directus URL set (already in sliplane.json)
- [ ] Directus token obtained and set in Sliplane dashboard
- [ ] Google Maps API key obtained and set in Sliplane dashboard
- [ ] Google Maps API key restricted to production domain
- [ ] (Optional) Google Client ID set if using Calendar
- [ ] (Optional) Clerk webhook secret set if using webhooks
- [ ] Build and deploy successful
- [ ] Test authentication flows
- [ ] Test maps functionality
- [ ] Verify all API calls work

## 🚀 Deployment Steps

1. **Set Environment Variables** (as listed above)

2. **Deploy to Sliplane**
   ```bash
   npm run build
   # Then upload dist/ folder to Sliplane or use Git integration
   ```

3. **Verify Deployment**
   - Check build logs in Sliplane dashboard
   - Verify environment variables are loaded
   - Test the live site

4. **Monitor**
   - Check browser console for errors
   - Verify API calls are working
   - Test key functionality

---

**Last Updated**: _______________
**Production Domain**: app.strandlyeu.com

