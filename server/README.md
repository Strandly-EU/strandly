# Clerk Webhook Server

Express.js server for handling Clerk webhook events and syncing user data with Directus.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Create `.env` File

Create a `.env` file in this directory with:

```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=TGiIyGaYHwbxKeM1WfskDfk8TbYnCd8b
PORT=3001
```

### 3. Start Server

**Development (with auto-reload)**:
```bash
npm run dev
```

**Production**:
```bash
npm run build
npm start
```

## 📡 Endpoints

- **Webhook**: `http://localhost:3001/api/webhooks/clerk`
- **Health Check**: `http://localhost:3001/health`

## 🌐 Testing with ngrok

To expose localhost for Clerk webhooks:

```bash
# Start webhook server
npm run dev

# In another terminal, start ngrok
ngrok http 3001

# Use the ngrok URL in Clerk Dashboard:
# https://your-ngrok-id.ngrok-free.app/api/webhooks/clerk
```

## ✅ Verify It's Working

1. **Health Check**:
   ```bash
   curl http://localhost:3001/health
   ```
   Should return: `{"status":"ok","service":"clerk-webhook-handler",...}`

2. **Check Logs**:
   When a webhook is received, you should see:
   ```
   ✅ Webhook verified successfully
   👤 Processing user.created event
   ✅ User profile created
   ```

## 🔧 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `CLERK_WEBHOOK_SECRET` | Webhook signing secret from Clerk Dashboard | ✅ Yes |
| `VITE_DIRECTUS_URL` | Directus API URL | ✅ Yes |
| `VITE_DIRECTUS_TOKEN` | Directus static token with write permissions | ✅ Yes |
| `PORT` | Server port (default: 3001) | ❌ No |

## 📚 Documentation

See parent directory for:
- `WEBHOOK_LOCALHOST_TESTING.md` - Detailed localhost testing guide
- `WEBHOOK_SETUP_SUMMARY.md` - Quick start guide
- `CLERK_WEBHOOK_SETUP.md` - Complete setup guide



