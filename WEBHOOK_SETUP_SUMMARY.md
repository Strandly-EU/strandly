# Clerk Webhook Setup Summary

## ✅ What's Been Created

### 1. Webhook Handler (`server/api/webhooks/clerk.ts`)
- ✅ Signature verification using Svix
- ✅ Handles `user.created`, `user.updated`, `user.deleted` events
- ✅ Syncs users to Directus automatically
- ✅ Creates role-specific profiles (stylist/client)
- ✅ Proper error handling with retry support
- ✅ Supports both serverless (Vercel) and Express deployments

### 2. Express Server (`server/express-webhook-server.ts`)
- ✅ Complete Express server setup
- ✅ Raw body parsing for signature verification
- ✅ Health check endpoints
- ✅ Error handling middleware
- ✅ Ready for Render.com, Railway, Fly.io deployment

### 3. Configuration Files
- ✅ `vercel.json` - For Vercel serverless deployment
- ✅ `server/package.json` - Dependencies for webhook server
- ✅ `sliplane.json` - Updated with Clerk key (frontend)

### 4. Documentation
- ✅ `CLERK_WEBHOOK_SETUP.md` - Complete setup guide
- ✅ `WEBHOOK_DEPLOYMENT_OPTIONS.md` - Platform comparison
- ✅ `WEBHOOK_IMPLEMENTATION_CHECKLIST.md` - Step-by-step checklist

## 🚀 Quick Start Guide

### Step 1: Webhook Secret ✅

**Your webhook secret has been provided**: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`

⚠️ **Important**: Set this in your deployment platform environment variables (see Step 2).

### Step 1b: Configure Clerk Webhook Endpoint

1. Go to https://dashboard.clerk.com
2. Select your **Production** application
3. Navigate to **Webhooks** → **Add Endpoint** (or edit existing)
4. Subscribe to events:
   - ✅ `user.created`
   - ✅ `user.updated`  
   - ✅ `user.deleted`

**Note**: Set the webhook URL after deployment (Step 3).

### Step 2: Choose Deployment Platform

#### Option A: Vercel (Recommended - Easiest)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
cd strandly
vercel --prod
```

**Set Environment Variables in Vercel Dashboard**:
- `CLERK_WEBHOOK_SECRET` = `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`
- `VITE_DIRECTUS_URL` = `https://api.strandlyeu.com`
- `VITE_DIRECTUS_TOKEN` = Your Directus token

**Webhook URL**: `https://your-app.vercel.app/api/webhooks/clerk`

#### Option B: Render.com

1. Create new **Web Service** in Render
2. Connect GitHub repository
3. Configure:
   - Root Directory: `strandly/server`
   - Build Command: `npm install`
   - Start Command: `node express-webhook-server.ts`
4. Set environment variables
5. Deploy

**Webhook URL**: `https://your-app.onrender.com/webhooks/clerk`

### Step 3: Update Clerk Webhook URL

1. Go back to Clerk Dashboard → Webhooks
2. Update endpoint URL to your deployed webhook URL
3. Save

### Step 4: Test

1. Create a test user in your production app
2. Check Clerk Dashboard → Webhooks → Recent Deliveries
   - Status should be **200 OK**
   - Response should show "Webhook received"
3. Verify in Directus:
   - User created in `user_profiles`
   - Role-specific profile created (stylist/client)

## 📋 Environment Variables Summary

### Required for Webhook Server
```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=your_directus_static_token_with_write_permissions
```

**Note**: Your webhook secret is `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq` - set this in your deployment platform.

### Optional
```env
PORT=3001  # For Express server (default: 3001)
NODE_ENV=production
```

## 🔐 Security Best Practices

1. ✅ **Webhook signature verification** - Implemented with Svix
2. ✅ **Secret management** - Stored in environment variables
3. ✅ **HTTPS only** - Required for production webhooks
4. ✅ **Directus token permissions** - Minimal required permissions
5. ✅ **Error handling** - No sensitive data in error messages

## 📊 What Gets Synced

### `user.created` Event
- Creates `user_profiles` entry with:
  - `clerk_user_id` (Clerk user ID)
  - `email`, `first_name`, `last_name`, `phone_number`
  - `user_type` (from Clerk metadata or defaults to 'client')
  - `status: 'published'`
- Creates role-specific profile:
  - `stylist_profiles` if `user_type === 'stylist'`
  - `client_profiles` if `user_type === 'client'`

### `user.updated` Event
- Updates `user_profiles` with:
  - Email changes
  - Name changes
  - Phone changes
  - Avatar updates

### `user.deleted` Event
- Soft deletes user (sets `status: 'archived'`)
- Or hard deletes (configurable in handler)

## 🎯 User Type Detection

The webhook determines user type from Clerk metadata in this order:

1. `public_metadata.userType`
2. `unsafe_metadata.userType`
3. Default: `'client'`

**To set user type during signup**:
```typescript
await clerk.client.users.create({
  emailAddress: ['user@example.com'],
  publicMetadata: {
    userType: 'stylist' // or 'client'
  }
});
```

## 🐛 Common Issues & Solutions

### "Missing svix headers"
- ✅ Ensure webhook URL is correct
- ✅ Check that Clerk is sending headers
- ✅ Verify HTTPS is enabled

### "Webhook verification failed"
- ✅ Check `CLERK_WEBHOOK_SECRET` matches Clerk dashboard
- ✅ Verify secret starts with `whsec_`
- ✅ For Express: Ensure using `express.raw()` middleware

### "Directus API error"
- ✅ Verify Directus token is valid
- ✅ Check token has write permissions
- ✅ Test token manually with Directus API

### User not created in Directus
- ✅ Check webhook delivery in Clerk dashboard
- ✅ Review server logs for errors
- ✅ Verify Directus collections exist
- ✅ Check token permissions

## 📚 Next Steps

1. **Deploy webhook handler** (choose platform from options)
2. **Set environment variables** in deployment platform
3. **Configure Clerk webhook** with your deployed URL
4. **Test with a user signup**
5. **Monitor webhook deliveries** in Clerk dashboard
6. **Set up alerts** for failures (optional but recommended)

## 📞 Support Resources

- **Setup Guide**: See `CLERK_WEBHOOK_SETUP.md`
- **Deployment Options**: See `WEBHOOK_DEPLOYMENT_OPTIONS.md`
- **Checklist**: See `WEBHOOK_IMPLEMENTATION_CHECKLIST.md`
- **Clerk Docs**: https://clerk.com/docs/integrations/webhooks/overview
- **Svix Docs**: https://docs.svix.com/

---

**Ready to deploy?** Follow the Quick Start Guide above!

**Need help?** Check the troubleshooting section or review the detailed guides.

