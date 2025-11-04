# ✅ Clerk Webhook Configuration Summary

## 🔐 Your Credentials

| Item | Value |
|------|-------|
| **Clerk Publishable Key** | `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k` |
| **Webhook Secret** | `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq` |
| **Webhook URL (ngrok)** | `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk` |
| **Directus URL** | `https://api.strandlyeu.com` |
| **Directus Token** | ⚠️ **Still need to set** |

## ✅ What's Configured

1. ✅ **Webhook Handler Created**
   - Location: `server/api/webhooks/clerk.ts`
   - Signature verification: ✅
   - Event handling: `user.created`, `user.updated`, `user.deleted` ✅

2. ✅ **Express Server Ready**
   - Location: `server/express-webhook-server.ts`
   - Routes: `/webhooks/clerk` and `/api/webhooks/clerk` ✅
   - Raw body parsing for signature verification ✅

3. ✅ **Clerk Dashboard**
   - Webhook URL: Set to your ngrok URL
   - Events: Subscribe to `user.created`, `user.updated`, `user.deleted`
   - Signing Secret: `whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq`

## ⏳ What You Need to Do

### 1. Get Directus Token
- Go to: `https://api.strandlyeu.com/admin`
- Settings → Access Tokens → Create Static Token
- Permissions: Read/Write

### 2. Set Environment Variables

Create `.env` in `strandly/server/`:
```env
CLERK_WEBHOOK_SECRET=whsec_JPvGWN3uYEoRxep4vz/4mnW5CjLiNTlq
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=[get from step 1]
PORT=3001
```

### 3. Start Webhook Server

```bash
cd strandly/server
npm install express svix
node express-webhook-server.ts
```

### 4. Configure Clerk Dashboard

1. Go to https://dashboard.clerk.com
2. Webhooks → Your endpoint
3. Set URL: `https://paginal-semipsychologically-ciara.ngrok-free.dev/api/webhooks/clerk`
4. Subscribe to: `user.created`, `user.updated`, `user.deleted`
5. Save

### 5. Test

Create a user in your app and verify:
- ✅ Webhook received (check server logs)
- ✅ Status 200 in Clerk dashboard
- ✅ User created in Directus

## 📚 Documentation

- Quick Start: `NGROK_WEBHOOK_QUICK_START.md`
- Full Guide: `CLERK_WEBHOOK_SETUP.md`
- ngrok Setup: `WEBHOOK_NGROK_SETUP.md`

---

**Ready to test!** Follow steps above.



