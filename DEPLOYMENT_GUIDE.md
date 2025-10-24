# 🚀 Strandly PWA Deployment Guide

This guide covers deployment options for the Strandly PWA application.

## 📦 Available Deployment Options

### 1. Sliplane (Recommended)
**Best for:** Static hosting with global CDN, easy setup, cost-effective

#### Quick Deploy to Sliplane:
```bash
# 1. Prepare deployment package
npm run sliplane:prepare

# 2. Go to https://sliplane.io
# 3. Sign in with GitHub
# 4. Create new project: "strandly-pwa"
# 5. Upload: strandly-pwa-deployment.tar.gz
# 6. Configure environment variables
# 7. Deploy!
```

#### Sliplane Features:
- ✅ Global CDN for fast loading
- ✅ Automatic HTTPS
- ✅ Environment variable management
- ✅ Custom domain support
- ✅ API proxy configuration
- ✅ Security headers
- ✅ Build optimization

### 2. Render (Current)
**Best for:** Full-stack applications with backend services

#### Deploy to Render:
```bash
# 1. Connect GitHub repository
# 2. Configure environment variables
# 3. Deploy automatically on push
```

### 3. Vercel
**Best for:** Next.js applications, serverless functions

#### Deploy to Vercel:
```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Deploy
vercel --prod
```

### 4. Netlify
**Best for:** Static sites with form handling

#### Deploy to Netlify:
```bash
# 1. Connect GitHub repository
# 2. Build command: npm run build
# 3. Publish directory: dist
# 4. Deploy!
```

## 🔧 Environment Variables

### Required Variables:
```env
NODE_ENV=production
VITE_DIRECTUS_URL=https://strandly.onrender.com
VITE_DIRECTUS_TOKEN=hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN
VITE_GOOGLE_MAPS_API_KEY=AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

### Optional Variables:
```env
VITE_APP_VERSION=1.0.0
VITE_APP_NAME=Strandly PWA
```

## 📁 Deployment Files

### Sliplane Configuration:
- `sliplane.json` - Main Sliplane configuration
- `.sliplane.env` - Environment variables template
- `vite.sliplane.config.ts` - Optimized Vite build config
- `deploy-sliplane.sh` - Deployment preparation script

### Build Output:
- `dist/` - Production build directory
- `strandly-pwa-deployment.tar.gz` - Complete deployment package

## 🚀 Quick Start Commands

```bash
# Build for production
npm run build

# Prepare for Sliplane
npm run sliplane:prepare

# Deploy to Sliplane
npm run deploy:sliplane

# Build for Sliplane specifically
npm run sliplane:build
```

## 🌐 Post-Deployment

### 1. Verify Deployment:
- Check if the app loads correctly
- Test API connections
- Verify authentication flow
- Test responsive design

### 2. Configure Custom Domain:
- Add domain in Sliplane dashboard
- Update DNS records
- Enable SSL certificate

### 3. Monitor Performance:
- Check Sliplane analytics
- Monitor API response times
- Test from different locations

## 🛠️ Troubleshooting

### Common Issues:

1. **Build Fails:**
   ```bash
   # Clear cache and rebuild
   rm -rf node_modules dist
   npm ci
   npm run build
   ```

2. **API Calls Fail:**
   - Check environment variables
   - Verify Directus URL and token
   - Check CORS configuration

3. **Authentication Issues:**
   - Verify Clerk configuration
   - Check webhook secrets
   - Ensure redirect URLs are correct

### Debug Commands:
```bash
# Check build output
ls -la dist/

# Verify deployment package
tar -tzf strandly-pwa-deployment.tar.gz

# Test local build
npm run preview
```

## 📊 Performance Optimization

### Build Optimizations:
- Code splitting by feature
- Tree shaking for unused code
- Asset compression
- Lazy loading for routes

### Runtime Optimizations:
- Service worker for caching
- Image optimization
- API response caching
- CDN delivery

## 🔒 Security Considerations

### Headers Configured:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### Environment Security:
- API keys in environment variables
- No sensitive data in build
- HTTPS enforcement
- CORS properly configured

## 📞 Support

- **Sliplane Docs:** https://docs.sliplane.io/guides/
- **Strandly Issues:** https://github.com/Strandly-EU/strandly/issues
- **Deployment Issues:** Check the deployment logs in Sliplane dashboard

---

**Ready to deploy?** Run `npm run sliplane:prepare` to get started! 🚀


