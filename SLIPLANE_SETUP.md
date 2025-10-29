# Sliplane Deployment Setup Guide

Complete guide for deploying Strandly to Sliplane with all necessary API keys.

## 🚀 Quick Start

### 1. Prepare Your API Keys

You'll need to collect these API keys before deploying:

#### ✅ Already Configured
- **Clerk Publishable Key**: `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k` ✅
- **Directus URL**: `https://api.strandlyeu.com` ✅

#### ⚠️ Need to Obtain

1. **Directus Static Token**
   - Go to your Directus admin: `https://api.strandlyeu.com/admin`
   - Navigate to **Settings** → **Access Tokens**
   - Create a new **Static Token** with:
     - Permissions: Read/Write (or as needed)
     - Expiration: Never (for production)
   - Copy the token

2. **Google Maps API Key**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create or select a project
   - Enable APIs:
     - **Maps JavaScript API**
     - **Places API**
   - Go to **Credentials** → **Create Credentials** → **API Key**
   - Copy the API key
   - **Important**: Restrict the key:
     - Application restrictions: **HTTP referrers**
     - Add: `app.strandlyeu.com/*`
     - API restrictions: Only enable **Maps JavaScript API** and **Places API**

### 2. Deploy to Sliplane

#### Option A: Using Sliplane Dashboard (Recommended)

1. **Go to Sliplane**: https://sliplane.io
2. **Sign in** with your account
3. **Create New Project**:
   - Name: `strandly-pwa`
   - Platform: **Static Site**
   - Framework: **Vite**

4. **Connect Repository** (if using Git):
   - Connect your GitHub/GitLab repository
   - Select the `strandly` folder
   - Branch: `main` or `production`

5. **Set Environment Variables**:
   Go to **Settings** → **Environment Variables** and add:

   ```env
   # Clerk (Production)
   VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
   
   # Directus
   VITE_DIRECTUS_URL=https://api.strandlyeu.com
   VITE_DIRECTUS_TOKEN=your_directus_token_here
   
   # Google Maps
   VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key_here
   ```

6. **Configure Build Settings**:
   - Build Command: `npm ci && npm run build`
   - Output Directory: `dist`
   - Node Version: `18`

7. **Deploy**:
   - Click **Deploy Now** or push to your connected branch

#### Option B: Using Sliplane CLI

1. **Install Sliplane CLI**:
   ```bash
   npm install -g @sliplane/cli
   ```

2. **Login**:
   ```bash
   sliplane login
   ```

3. **Deploy**:
   ```bash
   cd strandly
   npm run build
   sliplane deploy
   ```

### 3. Post-Deployment

1. **Verify Environment Variables**
   - Check Sliplane logs to ensure variables are loaded
   - Verify in browser console (client-side vars only)

2. **Test Key Functionality**
   - ✅ Sign up/Sign in (Clerk)
   - ✅ Load stylists (Directus)
   - ✅ Maps display (Google Maps)
   - ✅ Location search (Google Places)

3. **Check Domain Configuration**
   - Configure custom domain: `app.strandlyeu.com`
   - Update DNS settings if needed
   - Verify SSL certificate

## 📋 Environment Variables Reference

| Variable | Required | Example | Where to Get |
|----------|----------|---------|--------------|
| `VITE_CLERK_PUBLISHABLE_KEY` | ✅ Yes | `pk_live_...` | [Clerk Dashboard](https://dashboard.clerk.com) |
| `VITE_DIRECTUS_URL` | ✅ Yes | `https://api.strandlyeu.com` | Your Directus instance |
| `VITE_DIRECTUS_TOKEN` | ✅ Yes | `token...` | Directus Admin → Access Tokens |
| `VITE_GOOGLE_MAPS_API_KEY` | ✅ Yes | `AIza...` | [Google Cloud Console](https://console.cloud.google.com) |
| `VITE_GOOGLE_CLIENT_ID` | ⚠️ Optional | `...apps.googleusercontent.com` | Google Cloud Console (for Calendar) |
| `CLERK_WEBHOOK_SECRET` | ⚠️ Optional | `whsec_...` | Clerk Dashboard → Webhooks |
| `CLERK_SECRET_KEY` | ⚠️ Optional | `sk_live_...` | Clerk Dashboard → API Keys |

## 🔧 Build Configuration

The `sliplane.json` file is configured with:

```json
{
  "build": {
    "command": "npm ci && npm run build",
    "output": "dist"
  },
  "env": {
    "VITE_CLERK_PUBLISHABLE_KEY": "pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k",
    "VITE_DIRECTUS_URL": "https://api.strandlyeu.com"
  }
}
```

**Important**: Sensitive values like `VITE_DIRECTUS_TOKEN` should be set in the Sliplane dashboard, not in the config file.

## 🐛 Troubleshooting

### Build Fails
- Check Node version (should be 18+)
- Verify all dependencies are in `package.json`
- Check build logs in Sliplane dashboard

### Environment Variables Not Loading
- Ensure variables start with `VITE_` for client-side access
- Check variable names match exactly (case-sensitive)
- Verify variables are set in Sliplane dashboard, not just config file

### API Calls Fail
- Verify Directus token has correct permissions
- Check Directus URL is accessible
- Verify CORS is configured correctly in Directus

### Maps Not Loading
- Verify Google Maps API key is correct
- Check API restrictions allow your domain
- Ensure Maps JavaScript API is enabled
- Check browser console for API errors

### Authentication Issues
- Verify Clerk publishable key is correct
- Check Clerk dashboard for allowed origins
- Verify redirect URLs are configured correctly

## ✅ Pre-Deployment Checklist

- [ ] Clerk production key obtained (`pk_live_...`)
- [ ] Directus static token created
- [ ] Google Maps API key created and restricted
- [ ] All environment variables documented
- [ ] `sliplane.json` configured
- [ ] Build tested locally (`npm run build`)
- [ ] Environment variables set in Sliplane dashboard
- [ ] Domain configured (if using custom domain)
- [ ] DNS records updated (if needed)

## 📞 Support

If you encounter issues:
1. Check Sliplane build logs
2. Review browser console errors
3. Verify all API keys are correct
4. Check API quotas/limits
5. Review this guide's troubleshooting section

---

**Ready to deploy?** Follow the Quick Start section above!

