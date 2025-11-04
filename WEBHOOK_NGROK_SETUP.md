# Webhook Testing with ngrok

## ✅ Your ngrok Webhook URL

**Webhook Endpoint**: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks`

⚠️ **Note**: This is for **local development/testing**. You'll need a production URL for production deployment.

## 🚀 Local Testing Setup

### Step 1: Start Local Webhook Server

```bash
cd strandly/server

# Install dependencies if needed
npm install express svix

# Start the server
node express-webhook-server.ts
```

The server will start on `http://localhost:3001`

### Step 2: Configure ngrok (if not already running)

If your ngrok URL is already active, skip this. Otherwise:

```bash
# Install ngrok if needed
# macOS: brew install ngrok
# Or download from https://ngrok.com/download

# Start ngrok tunnel
ngrok http 3001
```

This will give you a public URL like: `https://paginal-semipsychologically-ciara.ngrok-free.dev`

### Step 3: Set Environment Variables Locally

Create `.env.local` in `strandly/server/` directory:

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=your_directus_token_here
PORT=3001
```

### Step 4: Configure Clerk Webhook

1. Go to https://dashboard.clerk.com
2. Select your **Production** application
3. Navigate to **Webhooks** → **Add Endpoint** (or edit existing)
4. Set **Webhook URL**: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks`
5. Subscribe to events:
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted`
6. **Copy Signing Secret**: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq` (already have this)
7. Save

### Step 5: Update Express Server for ngrok

The webhook handler is already set up. Just make sure your Express server is configured correctly.

**Your webhook endpoint**: `/api/webhooks/clerk` or `/webhooks/clerk`

Check your ngrok URL - if it's `/api/webhooks`, you may need to adjust the route.

## 🔧 Route Configuration

Based on your ngrok URL (`/api/webhooks`), you have two options:

### Option A: Use `/api/webhooks/clerk` route

Update `server/express-webhook-server.ts`:

```typescript
// Change from:
app.use('/webhooks/clerk', ...)

// To:
app.use('/api/webhooks/clerk', express.raw({ type: 'application/json', limit: '1mb' }), createExpressWebhookHandler());
```

### Option B: Keep current route and use reverse proxy

If you're using `vite.config.ts` proxy, make sure it forwards `/api/webhooks` correctly.

## 🧪 Testing

### Test 1: Health Check
```bash
curl https://paginal-semipsychologically-ciara.ngrok-free.dev/health
```

Should return:
```json
{"status":"ok","service":"clerk-webhook-handler","timestamp":"..."}
```

### Test 2: Create Test User

1. **Create a user** in your app (sign up)
2. **Check server logs** - should see:
   ```
   📨 Webhook received: user.created
   ✅ Webhook verified successfully
   👤 Processing user.created event
   ✅ User profile created
   ```
3. **Check Clerk Dashboard** → Webhooks → Recent Deliveries
   - Status: **200 OK** ✅
   - Response: `"Webhook received and processed"`
4. **Verify in Directus**:
   - Check `user_profiles` collection
   - User should be created

### Test 3: Update User

1. Update user profile in your app
2. Check webhook delivery: `user.updated` event
3. Verify user updated in Directus

## ⚠️ Important Notes

### ngrok Limitations
- ⚠️ **Free tier**: URL changes on restart (unless using paid plan)
- ⚠️ **Rate limits**: Free tier has request limits
- ⚠️ **For testing only**: Don't use ngrok for production

### Production Deployment
After testing, you need to:
1. Deploy webhook handler to production (Vercel, Render, etc.)
2. Update Clerk webhook URL to production endpoint
3. Keep ngrok only for local development

## 🔍 Troubleshooting

### Issue: "404 Not Found"
- Check ngrok is forwarding to correct port (3001)
- Verify route matches (`/api/webhooks/clerk` or `/webhooks/clerk`)
- Check Express server is running

### Issue: "Missing svix headers"
- Verify Clerk is sending webhook to your ngrok URL
- Check ngrok is properly forwarding headers
- Ensure no middleware is stripping headers

### Issue: Webhook not received
- Check ngrok URL is accessible from internet
- Verify Clerk webhook URL is correct
- Check ngrok dashboard for incoming requests
- Look at Express server logs

## 📊 Monitoring

### ngrok Dashboard
- View requests: https://dashboard.ngrok.com
- See request/response details
- Check for errors

### Clerk Dashboard
- Webhooks → Recent Deliveries
- Check status codes and responses
- View payloads

### Server Logs
Watch your Express server console for:
- ✅ Webhook verified successfully
- ✅ User profile created
- ❌ Any errors

## 🚀 Production Checklist

Once local testing works:

- [ ] Test webhook handler locally with ngrok ✅
- [ ] Deploy to production platform (Vercel/Render)
- [ ] Get production webhook URL
- [ ] Update Clerk webhook URL to production
- [ ] Test production webhook
- [ ] Remove/archive ngrok webhook (keep for dev)

---

**Current Setup**: ngrok local testing  
**Production Status**: ⏳ Pending deployment



