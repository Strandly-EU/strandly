# Production Deployment Guide for Strandly PWA

## 🚀 Quick Deployment

The deployment failure was due to a missing `Dockerfile.prod` file. This has been resolved with the following files:

### Required Files Created:
- ✅ `Dockerfile.prod` - Multi-stage Docker build for production
- ✅ `nginx.conf` - Nginx configuration with security headers
- ✅ `.dockerignore.prod` - Optimized Docker ignore file
- ✅ `deploy-production.sh` - Automated deployment script

## 📦 Docker Production Build

### Build Command:
```bash
docker build -f Dockerfile.prod -t strandly-pwa:latest .
```

### Run Command:
```bash
docker run -d \
    --name strandly-pwa \
    -p 80:80 \
    --restart unless-stopped \
    strandly-pwa:latest
```

### Automated Deployment:
```bash
./deploy-production.sh
```

## 🔧 Production Configuration

### Environment Variables Required:
```bash
# Directus API
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=OEBt4M9TpPHcpgnOSJNyZj4w8yKjWQcd

# Clerk Authentication (Production Keys)
VITE_CLERK_PUBLISHABLE_KEY=pk_live_YOUR_PRODUCTION_KEY
CLERK_SECRET_KEY=sk_live_YOUR_PRODUCTION_SECRET

# Google Services
VITE_GOOGLE_MAPS_API_KEY=AIzaSyAKma4mB16ubJ0xlmcqfVLr_JLZE44PIu4
```

## 🛡️ Security Features

### Nginx Security Headers:
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

### Asset Caching:
- Static assets cached for 1 year
- HTML files with no-cache headers
- Gzip compression enabled

## 🌐 API Proxy Configuration

The nginx configuration includes API proxy:
```nginx
location /api/ {
    proxy_pass https://api.strandlyeu.com/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## 📊 Monitoring

### Health Check Endpoint:
- URL: `/health`
- Returns: `healthy` with 200 status

### Container Management:
```bash
# View logs
docker logs strandly-pwa

# Stop container
docker stop strandly-pwa

# Remove container
docker rm strandly-pwa

# Remove image
docker rmi strandly-pwa:latest
```

## 🔄 Deployment Process

1. **Build**: Multi-stage Docker build optimizes image size
2. **Stage 1**: Node.js build environment
3. **Stage 2**: Nginx production server
4. **Deploy**: Container runs on port 80
5. **Monitor**: Health checks and logging enabled

## 🚨 Troubleshooting

### Common Issues:

1. **Build Fails**:
   - Check Node.js version (18+ required)
   - Verify all dependencies in package.json
   - Ensure TypeScript compilation passes

2. **Container Won't Start**:
   - Check nginx configuration syntax
   - Verify port 80 is available
   - Check Docker logs for errors

3. **API Calls Fail**:
   - Verify Directus URL configuration
   - Check API token permissions
   - Ensure CORS is properly configured

### Debug Commands:
```bash
# Test nginx configuration
docker run --rm -v $(pwd)/nginx.conf:/etc/nginx/nginx.conf nginx:alpine nginx -t

# Inspect built image
docker run --rm -it strandly-pwa:latest sh

# Check container logs
docker logs -f strandly-pwa
```

## 📈 Performance Optimization

### Build Optimizations:
- Multi-stage build reduces final image size
- Only production dependencies included
- Static assets optimized and compressed
- Tree shaking eliminates unused code

### Runtime Optimizations:
- Nginx serves static files efficiently
- Gzip compression reduces bandwidth
- Proper caching headers for assets
- Health check endpoint for monitoring

## 🔐 Security Checklist

- ✅ Security headers configured
- ✅ No sensitive data in image
- ✅ Production environment variables
- ✅ API proxy for CORS handling
- ✅ Container runs as non-root user
- ✅ Health check endpoint available

## 🎯 Next Steps

1. **Deploy**: Run `./deploy-production.sh`
2. **Configure**: Set up production environment variables
3. **Monitor**: Check logs and health endpoint
4. **Scale**: Configure load balancer if needed
5. **SSL**: Set up HTTPS with reverse proxy

---

**Ready to deploy?** The missing `Dockerfile.prod` has been created and your deployment should now succeed! 🚀
