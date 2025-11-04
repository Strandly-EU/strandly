# 🚀 ngrok Webhook Quick Start

## ✅ Your Setup

- **ngrok URL**: `https://paginal-semipsychologically-ciara.ngrok-free.dev`
- **Webhook Endpoint**: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk`
- **Webhook Secret**: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`

## 🎯 Quick Setup (5 Steps)

### Step 1: Set Environment Variables

Create `.env` file in `strandly/server/` directory:

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=your_directus_token_here
PORT=3001
```

### Step 2: Install Dependencies

```bash
cd strandly/server
npm install express svix
```

Or from root:
```bash
npm install express svix --prefix server/
```

### Step 3: Start Webhook Server

```bash
cd strandly/server
node express-webhook-server.ts
```

You should see:
```
🚀 Clerk webhook server running on port 3001
📡 Webhook endpoint: http://localhost:3001/api/webhooks/clerk
🌐 For ngrok: Use https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk
```

### Step 4: Verify ngrok is Running

Check that ngrok is forwarding to port 3001:
```bash
# Check ngrok status
curl https://paginal-semipsychologically-ciara.ngrok-free.dev/health
```

Should return: `{"status":"ok","service":"clerk-webhook-handler",...}`

### Step 5: Configure Clerk Dashboard

1. Go to https://dashboard.clerk.com
2. Select your **Production** application
3. Navigate to **Webhooks** → **Add Endpoint** (or edit existing)
4. Set **Webhook URL**: 
   ```
   https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk
   ```
5. Subscribe to events:
   - ✅ `user.created`
   - ✅ `user.updated`
   - ✅ `user.deleted`
6. **Signing Secret** is already set: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`
7. Click **Save**

## 🧪 Test It!

### Test 1: Health Check
```bash
curl https://paginal-semipsychologically-ciara.ngrok-free.dev/health
```

### Test 2: Create a User
1. Go to your app and **sign up a new user**
2. Watch your server logs - should see:
   ```
   📨 Webhook received: user.created
   ✅ Webhook verified successfully
   👤 Processing user.created event
   ✅ User profile created
   ```
3. Check Clerk Dashboard → Webhooks → Recent Deliveries
   - Status: **200 OK** ✅
4. Check Directus - user should be created!

## ✅ Routes Available

Your Express server now supports both:
- `/webhooks/clerk`
- `/api/webhooks/clerk` ← **Use this for ngrok**

**Full ngrok URL**: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk`

## 🔍 Troubleshooting

### Issue: "Cannot find module"
```bash
cd strandly/server
npm install express svix
```

### Issue: "Missing svix headers"
- Verify Clerk webhook URL is exactly: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk`
- Check ngrok is running: `ngrok http 3001`
- Verify server is running on port 3001

### Issue: Webhook not received
- Check ngrok dashboard: https://dashboard.ngrok.com
- Verify ngrok URL matches
- Check server logs for incoming requests
- Test health endpoint first

### Issue: "Directus API error"
- Verify `VITE_DIRECTUS_TOKEN` is set correctly
- Check token has write permissions
- Test token manually: `curl -H "Authorization: Bearer YOUR_TOKEN" https://api.strandlyeu.com/users/me`

## 📊 Monitoring

### Watch Server Logs
Keep your terminal open running the Express server to see:
- ✅ Webhook verification
- ✅ User creation/updates
- ❌ Any errors

### Clerk Dashboard
- **Webhooks** → **Recent Deliveries**
- Check status codes and response times
- View payloads and responses

### ngrok Dashboard
- https://dashboard.ngrok.com
- See all incoming requests
- Check request/response details

## ⚠️ Important Notes

1. **ngrok is for testing** - Use production deployment for live app
2. **ngrok URLs change** - Free tier URLs change on restart (unless paid)
3. **Update Clerk when ngrok restarts** - If ngrok URL changes, update Clerk webhook URL

## 🚀 Next Steps (After Testing)

Once local testing works:

1. ✅ Test webhook handler works with ngrok
2. ⏳ Deploy to production (Vercel/Render/etc.)
3. ⏳ Get production webhook URL
4. ⏳ Update Clerk webhook URL to production
5. ⏳ Test production webhook
6. ⏳ Keep ngrok for local development only

---

**Status**: Ready for testing! 🎉

Start your server and configure Clerk webhook URL as shown above.



