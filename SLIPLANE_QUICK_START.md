# 🚀 Sliplane Quick Start Guide

Your app is configured for Sliplane deployment with production Clerk key.

## ✅ Already Configured

- ✅ Clerk Production Key: `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k`
- ✅ Directus URL: `https://api.strandlyeu.com`
- ✅ Build configuration: `sliplane.json`
- ✅ Vite config: `vite.sliplane.config.ts`

## ⚠️ Still Need to Set

You must set these in **Sliplane Dashboard → Settings → Environment Variables**:

### 1. Directus Token
```
VITE_DIRECTUS_TOKEN=your_directus_static_token
```
**Get it**: Directus Admin (`https://api.strandlyeu.com/admin`) → Settings → Access Tokens

### 2. Google Maps API Key
```
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_key
```
**Get it**: [Google Cloud Console](https://console.cloud.google.com) → APIs & Services → Credentials → Create API Key

**Enable APIs**:
- Maps JavaScript API
- Places API

**Restrict to**: `app.strandlyeu.com/*`

## 🎯 Deployment Steps

### Option 1: Sliplane Dashboard (Easiest)

1. **Go to**: https://sliplane.io
2. **Sign in** or create account
3. **Create Project**:
   - Name: `strandly-pwa`
   - Type: **Static Site**
   - Framework: **Vite**
4. **Connect Repository** (GitHub/GitLab):
   - Select `strandly` folder
   - Branch: `main`
5. **Set Environment Variables**:
   - Go to **Settings** → **Environment Variables**
   - Add the two variables above
6. **Configure Build**:
   - Build Command: `npm ci && npm run build`
   - Output: `dist`
7. **Deploy**: Click **Deploy Now**

### Option 2: Manual Upload

```bash
# Build
npm run build:sliplane

# The dist/ folder is ready to upload to Sliplane
```

## 📋 Environment Variables Checklist

Add these in Sliplane Dashboard:

- [ ] `VITE_DIRECTUS_TOKEN` - Directus static token
- [ ] `VITE_GOOGLE_MAPS_API_KEY` - Google Maps API key

**Note**: `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_DIRECTUS_URL` are already in `sliplane.json` but you can override them in the dashboard if needed.

## 🔍 Verify Deployment

After deployment, check:

- [ ] App loads without errors
- [ ] Authentication works (sign up/sign in)
- [ ] Stylists list loads (Directus working)
- [ ] Maps display (Google Maps working)
- [ ] Location search works (Places API working)

## 📚 More Details

- Full guide: `SLIPLANE_SETUP.md`
- Environment variables: `SLIPLANE_ENV_TEMPLATE.md`
- Configuration: `sliplane.json`

---

**Quick Tip**: Test locally first with production keys to catch issues early!

```bash
# Create .env.local with production keys for testing
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=your_token
VITE_GOOGLE_MAPS_API_KEY=your_key

npm run dev
```



