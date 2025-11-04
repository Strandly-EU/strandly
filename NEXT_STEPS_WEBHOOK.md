# 🎯 Next Steps: Webhook Setup

## ✅ What You Have

- ✅ Webhook Secret: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`
- ✅ Production Clerk Key: `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k`
- ✅ Webhook handler code ready
- ✅ Directus URL: `https://api.strandlyeu.com`

## ⏳ What You Need to Do Next

### Step 1: Get Directus Token ⚠️ **REQUIRED**

You need a Directus static token with **write permissions**:

1. Go to: `https://api.strandlyeu.com/admin`
2. Navigate to: **Settings** → **Access Tokens**
3. Create **Static Token** with:
   - Permissions: Read/Write (or at minimum: Create, Update, Delete)
   - Expiration: Never (for production)
4. Copy the token

### Step 2: Deploy Webhook Handler

**Choose ONE option**:

#### 🟢 Option A: Vercel (Easiest - Recommended)

```bash
# Install CLI
npm i -g vercel

# Login
vercel login

# Deploy from strandly directory
cd strandly
vercel --prod
```

**Then in Vercel Dashboard**:
1. Go to **Settings** → **Environment Variables**
2. Add these 3 variables:
   ```
   CLERK_WEBHOOK_SECRET = whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
   VITE_DIRECTUS_URL = https://api.strandlyeu.com
   VITE_DIRECTUS_TOKEN = [your token from Step 1]
   ```
3. Redeploy (or wait for auto-deploy)

**Your webhook URL will be**: `https://your-project.vercel.app/api/webhooks/clerk`

#### 🟡 Option B: Render.com

1. Go to https://render.com
2. Create **New Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Root Directory**: `strandly/server`
   - **Build Command**: `npm install`
   - **Start Command**: `node express-webhook-server.ts`
5. Add Environment Variables:
   ```
   CLERK_WEBHOOK_SECRET = whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
   VITE_DIRECTUS_URL = https://api.strandlyeu.com
   VITE_DIRECTUS_TOKEN = [your token from Step 1]
   ```
6. Deploy

**Your webhook URL will be**: `https://your-service.onrender.com/webhooks/clerk`

### Step 3: Configure Clerk Webhook

1. Go to https://dashboard.clerk.com
2. Select your **Production** application
3. Navigate to **Webhooks**
4. **Add Endpoint** (or edit existing):
   - **URL**: `https://your-deployed-url.com/webhooks/clerk` (or `/api/webhooks/clerk` for Vercel)
   - **Events**:
     - ✅ `user.created`
     - ✅ `user.updated`
     - ✅ `user.deleted`
5. Save

### Step 4: Test

1. **Create a test user** in your production app
2. **Check Clerk Dashboard** → Webhooks → Recent Deliveries
   - Should show: **200 OK** ✅
   - Response: `"Webhook received"`
3. **Verify in Directus**:
   - Check `user_profiles` collection
   - User should be created with correct `clerk_user_id`

## 🔐 Security Checklist

- [ ] Webhook secret is in environment variables only (NOT in code)
- [ ] Directus token has minimal required permissions
- [ ] Webhook URL uses HTTPS
- [ ] Secrets not committed to Git (verify `.gitignore`)

## 📋 Quick Reference

| Item | Value |
|------|-------|
| **Webhook Secret** | `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq` |
| **Directus URL** | `https://api.strandlyeu.com` |
| **Clerk Key** | `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k` |
| **Directus Token** | ⚠️ **You need to get this** |
| **Webhook URL** | ⚠️ **Set after deployment** |

## 🆘 Need Help?

- Full guide: `CLERK_WEBHOOK_SETUP.md`
- Deployment options: `WEBHOOK_DEPLOYMENT_OPTIONS.md`
- Troubleshooting: Check webhook delivery logs in Clerk dashboard

---

**Ready to deploy?** Follow Step 2 above!



