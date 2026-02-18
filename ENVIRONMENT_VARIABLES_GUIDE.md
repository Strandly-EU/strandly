# 🔐 Environment Variables Guide

## ⚠️ Security Warning

**NEVER commit actual environment variables to Git!**

The values shown here are for reference. Always use your deployment platform's secure environment variable management.

## 📋 Variable Categories

### 🟢 Frontend Variables (Safe to expose in client-side code)

These start with `VITE_` and are embedded in the frontend bundle:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=...  # Static token for read-only operations
VITE_GOOGLE_MAPS_API_KEY=...
VITE_GOOGLE_CLIENT_ID=...
```

### 🔴 Backend-Only Variables (NEVER expose in frontend)

These should ONLY be set in your backend/server environment:

```env
# Clerk Backend
CLERK_SECRET_KEY=sk_live_...
CLERK_WEBHOOK_SECRET=whsec_...

# Directus Admin
DIRECTUS_ADMIN_EMAIL=...
DIRECTUS_ADMIN_PASSWORD=...

# Database
DB_HOST=...
DB_USER=...
DB_PASSWORD=...

# Storage
STORAGE_S3_KEY=...
STORAGE_S3_SECRET=...

# Security
SECRET=...
KEY=...
```

## 🎯 Where to Set Variables

### Frontend Deployment (Sliplane/Vercel/Netlify)

**Required:**

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b
VITE_GOOGLE_MAPS_API_KEY=your_key_here
```

**Set in:** Deployment platform dashboard → Environment Variables

### Backend/Directus Server

**Required:**

```env
# Directus Core
DIRECTUS_ADMIN_EMAIL=koechcreatives@gmail.com
DIRECTUS_ADMIN_PASSWORD=your_secure_password
DIRECTUS_URL=https://api.strandlyeu.com
PUBLIC_URL=https://app.strandlyeu.com

# Database
DB_HOST=aws-0-eu-central-1.pooler.supabase.com
DB_PORT=6543
DB_DATABASE=postgres
DB_USER=postgres.inpqwwwjjaiqubpblnom
DB_PASSWORD=your_secure_password

# Storage (S3/Backblaze)
STORAGE_S3_BUCKET=strandlyeu
STORAGE_S3_REGION=eu-central-003
STORAGE_S3_ENDPOINT=https://s3.eu-central-003.backblazeb2.com
STORAGE_S3_KEY=003dbfdc317a5650000000002
STORAGE_S3_SECRET=your_s3_secret
STORAGE_S3_FORCE_PATH_STYLE=true

# Security
SECRET=6d9e42e0f934fd39302c4fd06c408ed9
KEY=c361cb0303494503ade353c75d5f0979

# CORS
CORS_ENABLED=true
CORS_ORIGIN=https://app.strandlyeu.com,https://www.strandlyeu.com

# Sessions
REFRESH_TOKEN_COOKIE_SECURE=true
SESSION_COOKIE_SECURE=true
```

**Set in:** Directus server environment variables or `.env` file (server-side only)

### Webhook Handler (Separate Backend Service)

**Required:**

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
CLERK_SECRET_KEY=sk_live_LzdXyKpatBLXJjIm5lYMGNjKAnDNq8uZ0MTLTMX6bO
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b
PORT=3001
```

**Set in:** Webhook handler deployment environment

## 🚨 Security Best Practices

### ✅ DO:

- Use strong, unique passwords for admin accounts
- Rotate secrets regularly
- Use different values for dev/staging/production
- Store secrets in deployment platform's secure vault
- Restrict CORS to production domains only
- Enable SSL/TLS for database connections
- Use secure cookies (`SECURE=true`) in production

### ❌ DON'T:

- Commit secrets to Git
- Share secrets in public channels
- Use production secrets in development
- Expose backend variables in frontend
- Use weak passwords
- Leave default admin passwords

## 🔄 Current Production Configuration

### ✅ Frontend Variables (Set in Sliplane)

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k ✅
VITE_DIRECTUS_URL=https://api.strandlyeu.com ✅
VITE_DIRECTUS_TOKEN=TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b ✅
```

### ✅ Backend/Directus Server

All Directus configuration is set in the Directus server environment.

### ✅ Webhook Handler

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq ✅
CLERK_SECRET_KEY=sk_live_LzdXyKpatBLXJjIm5lYMGNjKAnDNq8uZ0MTLTMX6bO ✅
```

## 📝 Notes on Provided Values

### Directus Admin Credentials

⚠️ **Security**: The admin password `p@55word` should be changed to a stronger password.

**To change:**

1. Login to Directus admin panel
2. Go to Settings → Admin Users
3. Change password to a strong, unique password
4. Update environment variable on server

### Database Credentials

✅ Using Supabase managed PostgreSQL

- Connection pooler: `aws-0-eu-central-1.pooler.supabase.com`
- SSL should be enabled in production (`DB_SSL=true`)

### CORS Configuration

Current origins include localhost for development. For production-only:

```env
CORS_ORIGIN=https://app.strandlyeu.com,https://www.strandlyeu.com,https://api.strandlyeu.com
```

### Cookie Security

⚠️ For production, enable secure cookies:

```env
REFRESH_TOKEN_COOKIE_SECURE=true
SESSION_COOKIE_SECURE=true
```

### Rate Limiting

✅ Currently disabled. Consider enabling for production:

```env
RATE_LIMITER_ENABLED=true
RATE_LIMITER_POINTS=25
RATE_LIMITER_DURATION=1
```

## 🔍 Verification Checklist

- [ ] All frontend variables set in deployment platform
- [ ] All backend variables set in Directus server
- [ ] Webhook handler variables set
- [ ] No secrets committed to Git
- [ ] Strong passwords for admin accounts
- [ ] Secure cookies enabled for production
- [ ] CORS restricted to production domains
- [ ] SSL enabled for database connections
- [ ] Rate limiting enabled (recommended)

---

**Status**: Environment variables documented ✅

**Next**: Verify all variables are set correctly in each deployment environment.
