# 🚀 Quick Start: Webhook Server

## ✅ All Fixed!

The webhook server is now ready to run. Here's how:

### Step 1: Navigate to Server Directory

```bash
cd strandly/server
```

### Step 2: Start the Server

```bash
npm run dev
```

**Expected output**:
```
🚀 Clerk webhook server running on port 3001
📡 Webhook endpoints:
   - http://localhost:3001/webhooks/clerk
   - http://localhost:3001/api/webhooks/clerk
💚 Health check: http://localhost:3001/health
```

### Step 3: Test Health Check

Open another terminal and run:
```bash
curl http://localhost:3001/health
```

Should return: `{"status":"ok","service":"clerk-webhook-handler",...}`

## 🌐 For Clerk Webhooks (with ngrok)

If you want Clerk to send webhooks to your local server:

1. **Start ngrok** (in a new terminal):
   ```bash
   ngrok http 3001
   ```

2. **Copy the HTTPS URL** (e.g., `https://abc123.ngrok-free.app`)

3. **Configure Clerk Dashboard**:
   - Go to https://dashboard.clerk.com
   - Production App → Webhooks → Add/Edit Endpoint
   - URL: `https://your-ngrok-id.ngrok-free.app/api/webhooks/clerk`
   - Subscribe to: `user.created`, `user.updated`, `user.deleted`
   - Save

## ✅ Verify It's Working

1. **Create a test user** in your app
2. **Check server logs** - Should see:
   ```
   ✅ Webhook verified successfully
   👤 Processing user.created event
   ✅ User profile created
   ```
3. **Check Directus** - New user should appear in `user_profiles` collection

## 📁 Environment Variables

The `.env` file is already created with:
- ✅ `CLERK_WEBHOOK_SECRET`
- ✅ `VITE_DIRECTUS_URL`
- ✅ `VITE_DIRECTUS_TOKEN`
- ✅ `PORT=3001`

All set! Just run `npm run dev` to start.

---

**Next**: Run `npm run dev` in the `strandly/server` directory!



