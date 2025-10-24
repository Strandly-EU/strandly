# Sliplane Deployment Guide for Strandly PWA

This guide explains how to deploy the Strandly PWA to [Sliplane](https://docs.sliplane.io/guides/), a modern static hosting platform.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- Sliplane account (sign up at [sliplane.io](https://sliplane.io))
- Sliplane CLI installed

### Installation

1. **Install Sliplane CLI:**
   ```bash
   npm install -g @sliplane/cli
   ```

2. **Login to Sliplane:**
   ```bash
   npm run sliplane:login
   ```

3. **Deploy the application:**
   ```bash
   npm run deploy:sliplane
   ```

## 📁 Configuration Files

### `sliplane.json`
Main configuration file for Sliplane deployment:
- **Type:** Static site
- **Build Command:** `npm ci && npm run build`
- **Output Directory:** `dist`
- **Environment Variables:** All necessary API keys and URLs
- **Routes:** API proxy configuration for Directus
- **Headers:** Security and caching headers

### `.sliplane.env`
Environment variables template for Sliplane:
- Directus API configuration
- Google Maps API key
- Clerk authentication settings
- Build configuration

### `vite.sliplane.config.ts`
Optimized Vite configuration for Sliplane:
- Production-optimized build settings
- Chunk splitting for better performance
- Sourcemap disabled for production
- Asset optimization

## 🔧 Available Scripts

```bash
# Deploy to Sliplane
npm run deploy:sliplane

# Login to Sliplane
npm run sliplane:login

# Deploy without build (if already built)
npm run sliplane:deploy

# Check deployment status
npm run sliplane:status
```

## 🌐 Environment Variables

The following environment variables are configured for Sliplane:

| Variable | Description | Value |
|----------|-------------|-------|
| `NODE_ENV` | Environment | `production` |
| `VITE_DIRECTUS_URL` | Directus API URL | `https://strandly.onrender.com` |
| `VITE_DIRECTUS_TOKEN` | Directus API Token | `hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN` |
| `VITE_GOOGLE_MAPS_API_KEY` | Google Maps API Key | `AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | `your_google_client_id_here` |
| `CLERK_WEBHOOK_SECRET` | Clerk Webhook Secret | `whsec_your_webhook_secret_here` |

## 🔄 API Proxy Configuration

Sliplane is configured to proxy API requests to your Directus backend:

- `/api/*` → `https://strandly.onrender.com/*`
- `/directus/*` → `https://strandly.onrender.com/*`

This ensures CORS issues are resolved and API calls work seamlessly.

## 🛡️ Security Headers

The following security headers are configured:

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## 📦 Build Optimization

The Sliplane build is optimized for:

- **Code Splitting:** Vendor, router, UI, and service chunks
- **Asset Optimization:** Compressed and cached static assets
- **Tree Shaking:** Unused code elimination
- **Minification:** Terser minification for production

## 🚀 Deployment Process

1. **Build:** `npm ci && npm run build`
2. **Verify:** Check `dist` directory exists
3. **Deploy:** Upload to Sliplane
4. **Configure:** Set up custom domain (optional)

## 🔍 Monitoring

After deployment, you can monitor your application:

- **Status:** `npm run sliplane:status`
- **Logs:** Available in Sliplane dashboard
- **Analytics:** Built-in Sliplane analytics

## 🌍 Custom Domain

To set up a custom domain:

1. Go to your Sliplane dashboard
2. Navigate to your project settings
3. Add your custom domain
4. Update DNS records as instructed

## 🆘 Troubleshooting

### Common Issues

1. **Build Fails:**
   - Check Node.js version (18+ required)
   - Verify all dependencies are installed
   - Check for TypeScript errors

2. **API Calls Fail:**
   - Verify Directus URL is correct
   - Check API token permissions
   - Ensure CORS is properly configured

3. **Authentication Issues:**
   - Verify Clerk configuration
   - Check webhook secrets
   - Ensure redirect URLs are correct

### Support

- [Sliplane Documentation](https://docs.sliplane.io/guides/)
- [Sliplane Support](https://sliplane.io/support)
- [Strandly Project Issues](https://github.com/Koech-Creatives/strandly/issues)

## 📊 Performance

Sliplane provides:
- **Global CDN:** Fast content delivery worldwide
- **Automatic HTTPS:** SSL certificates included
- **Edge Caching:** Optimized static asset delivery
- **Compression:** Automatic gzip/brotli compression

---

**Ready to deploy?** Run `npm run deploy:sliplane` to get started! 🚀


