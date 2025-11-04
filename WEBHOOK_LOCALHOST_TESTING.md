# 🧪 Testing Webhooks on Localhost

## ✅ Webhook Status Check

### Is the Webhook Server Running?

The webhook handler is **NOT running automatically** on localhost. You need to start it manually.

## 🚀 Quick Start for Localhost Testing

### Step 1: Start the Webhook Server

```bash
cd strandly/server
npm install  # First time only
npm run dev   # Starts server with auto-reload
# OR
node express-webhook-server.ts  # Direct run
```

**Expected output**:
```
🚀 Clerk webhook server running on port 3001
📡 Webhook endpoints:
   - http://localhost:3001/webhooks/clerk
   - http://localhost:3001/api/webhooks/clerk
💚 Health check: http://localhost:3001/health
```

### Step 2: Set Environment Variables

Create `.env` file in `strandly/server/`:

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b
PORT=3001
```

### Step 3: Expose with ngrok (Optional but Recommended)

**If you want Clerk to send webhooks to localhost**, you need ngrok:

```bash
# Install ngrok (if not installed)
# macOS: brew install ngrok
# or download from https://ngrok.com/

# Start ngrok tunnel
ngrok http 3001
```

**Copy the HTTPS URL** (e.g., `https://your-ngrok-id.ngrok-free.app`)

### Step 4: Configure Clerk Dashboard

1. Go to https://dashboard.clerk.com
2. Select your **Production** application  
3. Navigate to **Webhooks** → **Add Endpoint** (or edit existing)
4. Set **Webhook URL**:
   - **With ngrok**: `https://your-ngrok-id.ngrok-free.app/api/webhooks/clerk`
   - **Direct localhost** (testing only): `http://localhost:3001/api/webhooks/clerk` ⚠️ Won't work from Clerk's servers
5. Subscribe to events:
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted`
6. **Signing Secret**: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`
7. Save

### Step 5: Test the Webhook

1. **Create a test user** in your app
2. **Check webhook server logs** - Should see:
   ```
   ✅ Webhook verified successfully
   👤 Processing user.created event
   🔄 Creating user profile in Directus
   ✅ User profile created
   ```
3. **Check Clerk Dashboard** → **Webhooks** → **Recent Deliveries**
   - Should show status: **200 OK**
   - Response time: < 2s

### Step 6: Verify in Directus

1. Go to https://api.strandlyeu.com/admin
2. Navigate to **user_profiles** collection
3. Verify new user was created with:
   - ✅ `clerk_user_id` matches Clerk user ID
   - ✅ `email` matches user email
   - ✅ `status` is `published`

## 🐛 Troubleshooting

### Issue: "Webhook not receiving events"

**Check**:
- ✅ Webhook server is running on port 3001
- ✅ Environment variables are set
- ✅ Clerk webhook URL is correct (use ngrok URL, not localhost)
- ✅ Events are subscribed in Clerk Dashboard

**Test locally**:
```bash
# Test health endpoint
curl http://localhost:3001/health

# Should return: {"status":"ok","service":"clerk-webhook-handler",...}
```

### Issue: "401 Unauthorized" or "Webhook verification failed"

**Cause**: Wrong `CLERK_WEBHOOK_SECRET`

**Fix**: Verify secret matches Clerk Dashboard → Webhooks → Signing Secret

### Issue: "Directus API error"

**Check**:
- ✅ `VITE_DIRECTUS_TOKEN` is valid
- ✅ Token has **Create**, **Update**, **Delete** permissions
- ✅ Directus server is accessible from your machine

## 📊 Monitoring

### Webhook Server Logs

Watch for these success indicators:
- ✅ `✅ Webhook verified successfully`
- ✅ `👤 Processing user.created event`
- ✅ `✅ User profile created`

Watch for errors:
- ❌ `❌ Error verifying webhook` - Secret mismatch
- ❌ `❌ Failed to create user profile` - Directus issue
- ❌ `❌ Error processing webhook` - Check full error message

### Clerk Dashboard

Monitor **Recent Deliveries**:
- **200 OK** = Success ✅
- **401/403** = Secret/authentication issue
- **500** = Server error (check logs)
- **Timeout** = Server not running or not accessible

## 💡 Quick Reference

**Local webhook server**: `http://localhost:3001/api/webhooks/clerk`  
**Health check**: `http://localhost:3001/health`  
**With ngrok**: `https://your-ngrok-id.ngrok-free.app/api/webhooks/clerk`

**Required env vars**:
- `CLERK_WEBHOOK_SECRET`
- `VITE_DIRECTUS_URL`
- `VITE_DIRECTUS_TOKEN`

---

**Status**: Webhook handler is ready, but needs to be started manually for localhost testing.



