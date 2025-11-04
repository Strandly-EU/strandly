# Clerk Webhook Setup Guide for Production

Complete guide to setting up Clerk webhooks for production authentication handling.

## 📋 Overview

Clerk webhooks allow your backend to be notified in real-time when users are created, updated, or deleted. This ensures your Directus database stays in sync with Clerk authentication.

## 🎯 What Webhooks Do

When a user performs these actions in Clerk:
- **Signs up** → Triggers `user.created` webhook
- **Updates profile** → Triggers `user.updated` webhook
- **Deletes account** → Triggers `user.deleted` webhook

Your webhook handler will:
1. Verify the webhook signature (security)
2. Sync user data to Directus
3. Create appropriate profiles (stylist/client)
4. Return success/error responses

## 📦 Prerequisites

- ✅ Production Clerk instance with webhook secret
- ✅ Directus API access with write permissions
- ✅ Backend server/serverless function (see deployment options)

## 🔧 Step 1: Get Webhook Secret from Clerk

1. **Go to Clerk Dashboard**: https://dashboard.clerk.com
2. **Select your Production application**
3. **Navigate to**: **Webhooks** → **Add Endpoint**
4. **Configure Webhook**:
   - **URL**: Your webhook endpoint URL (see deployment options below)
   - **Events to subscribe**:
     - ✅ `user.created`
     - ✅ `user.updated`
     - ✅ `user.deleted`
5. **Copy the Signing Secret**: `whsec_...`

## 🚀 Step 2: Choose Deployment Option

Since your frontend is on Sliplane (static hosting), you need a separate backend for webhooks:

### Option A: Vercel Serverless Functions (Recommended)

**Best for**: Easy deployment, automatic scaling, free tier available

1. **Create Vercel Project**:
   ```bash
   npm install -g vercel
   vercel login
   ```

2. **Project Structure**:
   ```
   strandly/
   └── server/
       └── api/
           └── webhooks/
               └── clerk.ts (already created)
   ```

3. **Create `vercel.json`**:
   ```json
   {
     "functions": {
       "server/api/webhooks/clerk.ts": {
         "runtime": "nodejs18.x"
       }
     },
     "rewrites": [
       {
         "source": "/api/webhooks/clerk",
         "destination": "/server/api/webhooks/clerk"
       }
     ]
   }
   ```

4. **Set Environment Variables in Vercel**:
   - `CLERK_WEBHOOK_SECRET` = Your webhook secret
   - `VITE_DIRECTUS_URL` = `https://api.strandlyeu.com`
   - `VITE_DIRECTUS_TOKEN` = Your Directus token

5. **Update Webhook URL in Clerk**:
   - URL: `https://your-app.vercel.app/api/webhooks/clerk`

### Option B: Render.com API Service

**Best for**: Simple Express server, good free tier

1. **Create `render.yaml`**:
   ```yaml
   services:
     - type: web
       name: strandly-webhook-server
       env: node
       buildCommand: npm install
       startCommand: node -r ts-node/register server/express-webhook-server.ts
       envVars:
         - key: CLERK_WEBHOOK_SECRET
           sync: false
         - key: VITE_DIRECTUS_URL
           value: https://api.strandlyeu.com
         - key: VITE_DIRECTUS_TOKEN
           sync: false
   ```

2. **Deploy**:
   - Connect GitHub repo to Render
   - Select `strandly` directory
   - Render will auto-deploy

3. **Update Webhook URL**:
   - URL: `https://strandly-webhook-server.onrender.com/webhooks/clerk`

### Option C: Railway.app

1. **Create new project** in Railway
2. **Connect repository**
3. **Configure**:
   - Root Directory: `strandly/server`
   - Start Command: `node express-webhook-server.ts`
4. **Add environment variables**
5. **Deploy**

### Option D: Fly.io or AWS Lambda

See detailed deployment guides in each platform's documentation.

## 📝 Step 3: Update Webhook Handler

The webhook handler is already created at:
- `server/api/webhooks/clerk.ts` (for serverless functions)
- Uses Express handler pattern for flexibility

**Key Features**:
- ✅ Signature verification using Svix
- ✅ Handles `user.created`, `user.updated`, `user.deleted`
- ✅ Creates user profiles in Directus
- ✅ Creates role-specific profiles (stylist/client)
- ✅ Error handling and retry support

## 🔐 Step 4: Environment Variables

Set these in your deployment platform:

### Required
```env
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_from_clerk_dashboard
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=your_directus_static_token_with_write_permissions
```

### Optional
```env
PORT=3001  # For Express server (default: 3001)
NODE_ENV=production
```

## ✅ Step 5: Test Webhook

### Testing Locally (Development)

1. **Use ngrok or similar** to expose local server:
   ```bash
   ngrok http 3001
   ```

2. **Update Clerk webhook URL** temporarily to ngrok URL

3. **Start webhook server**:
   ```bash
   cd strandly
   npm install express @clerk/backend svix
   node server/express-webhook-server.ts
   ```

4. **Test by creating a user** in your app

5. **Check logs** for webhook events

### Testing in Production

1. **Create a test user** in your production app
2. **Check webhook deliveries** in Clerk Dashboard:
   - Go to **Webhooks** → Your endpoint → **Recent Deliveries**
3. **Verify user created** in Directus admin
4. **Check server logs** for any errors

## 🔍 Step 6: Monitor Webhooks

### Clerk Dashboard
- **Webhooks** → Your endpoint → **Recent Deliveries**
- Check status codes (200 = success, 4xx/5xx = error)
- View payloads and responses

### Your Server Logs
Monitor for:
- ✅ Successful webhook processing
- ❌ Verification failures
- ❌ Directus API errors

### Recommended: Set Up Alerts
- Failed webhook deliveries (status != 200)
- Repeated failures from same event
- Directus API errors

## 🐛 Troubleshooting

### Issue: "Error verifying webhook"

**Cause**: Webhook secret mismatch

**Fix**:
1. Verify `CLERK_WEBHOOK_SECRET` matches Clerk dashboard
2. Ensure secret starts with `whsec_`
3. Check for extra spaces or newlines

### Issue: "User not found in Directus"

**Cause**: User profile wasn't created during signup

**Fix**:
1. Check Directus permissions for token
2. Verify token has write access to `user_profiles`
3. Check webhook logs for creation errors

### Issue: Webhook not receiving events

**Cause**: URL not accessible or events not subscribed

**Fix**:
1. Verify webhook URL is publicly accessible
2. Check Clerk dashboard → Webhooks → Events subscribed
3. Test URL with health check or curl

### Issue: Directus API errors

**Cause**: Invalid token or missing permissions

**Fix**:
1. Verify Directus token is valid
2. Check token has write permissions
3. Test token manually with Directus API

## 📊 Webhook Events Handled

### `user.created`
- Creates `user_profiles` entry
- Creates `stylist_profiles` or `client_profiles` based on `userType` metadata
- Sets initial status and defaults

### `user.updated`
- Updates `user_profiles` entry
- Syncs name, email, phone, avatar changes

### `user.deleted`
- Archives user in Directus (soft delete)
- Optionally hard deletes (configure in handler)

## 🔄 User Type Detection

The webhook handler determines user type from Clerk metadata:

1. **First**: Checks `public_metadata.userType` or `unsafe_metadata.userType`
2. **Fallback**: Defaults to `'client'`

**To set user type during signup**:
```typescript
// In your signup flow
await clerk.client.users.create({
  // ... other fields
  publicMetadata: {
    userType: 'stylist' // or 'client'
  }
});
```

## 🎯 Production Checklist

- [ ] Webhook secret obtained from Clerk dashboard
- [ ] Webhook endpoint deployed and accessible
- [ ] Environment variables set in deployment platform
- [ ] Webhook URL configured in Clerk dashboard
- [ ] Events subscribed: `user.created`, `user.updated`, `user.deleted`
- [ ] Directus token has write permissions
- [ ] Test user created successfully via webhook
- [ ] Monitoring/alerting set up
- [ ] Error logging configured

## 📚 Additional Resources

- [Clerk Webhooks Documentation](https://clerk.com/docs/integrations/webhooks/overview)
- [Svix Webhook Verification](https://docs.svix.com/receiving/verifying-payloads/how)
- [Directus API Documentation](https://docs.directus.io/reference/introduction.html)

## 🆘 Support

If you encounter issues:
1. Check webhook delivery logs in Clerk dashboard
2. Review server logs for detailed error messages
3. Verify all environment variables are set correctly
4. Test Directus API access manually
5. Review this guide's troubleshooting section

---

**Webhook URL**: _______________  
**Deployed On**: _______________  
**Status**: _______________



