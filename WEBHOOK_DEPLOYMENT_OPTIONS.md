# Webhook Deployment Options Quick Reference

Quick guides for deploying Clerk webhook handler on different platforms.

## 🚀 Option 1: Vercel (Recommended - Easiest)

**Best for**: Serverless functions, automatic scaling, free tier

### Setup:
1. Install Vercel CLI: `npm i -g vercel`
2. Login: `vercel login`
3. Deploy: `vercel --prod`

### Configuration:
- **File**: `vercel.json` (already created)
- **Handler**: `server/api/webhooks/clerk.ts`
- **Endpoint**: `https://your-app.vercel.app/api/webhooks/clerk`

### Environment Variables in Vercel Dashboard:
```
CLERK_WEBHOOK_SECRET=whsec_...
VITE_DIRECTUS_URL=https://api.strandlyeu.com
VITE_DIRECTUS_TOKEN=...
```

---

## 🖥️ Option 2: Render.com

**Best for**: Simple Express server, good free tier

### Setup:
1. Create new **Web Service** in Render
2. Connect GitHub repository
3. Configure:
   - **Root Directory**: `strandly/server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start` or `node express-webhook-server.ts`

### Create `render.yaml`:
```yaml
services:
  - type: web
    name: strandly-webhook-server
    env: node
    buildCommand: npm install
    startCommand: node express-webhook-server.ts
    envVars:
      - key: CLERK_WEBHOOK_SECRET
        sync: false
      - key: VITE_DIRECTUS_URL
        value: https://api.strandlyeu.com
      - key: VITE_DIRECTUS_TOKEN
        sync: false
```

### Endpoint:
`https://strandly-webhook-server.onrender.com/webhooks/clerk`

---

## 🚂 Option 3: Railway.app

**Best for**: Simple deployment, good DX

### Setup:
1. Create new project → **Deploy from GitHub**
2. Select `strandly/server` directory
3. Set environment variables
4. Deploy

### Configuration:
- **Start Command**: `node express-webhook-server.ts`
- **Port**: Railway auto-assigns (uses `PORT` env var)

---

## ☁️ Option 4: AWS Lambda + API Gateway

**Best for**: AWS infrastructure, enterprise scale

### Steps:
1. Create Lambda function
2. Upload code
3. Create API Gateway endpoint
4. Configure environment variables

### Handler:
Use AWS Lambda adapter or deploy as Express wrapper.

---

## 🛸 Option 5: Fly.io

**Best for**: Global edge deployment

### Create `fly.toml`:
```toml
app = "strandly-webhook"
primary_region = "iad"

[build]

[http_service]
  internal_port = 3001
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
```

---

## 📝 Quick Comparison

| Platform | Ease | Cost | Scaling | Best For |
|----------|------|------|---------|----------|
| **Vercel** | ⭐⭐⭐⭐⭐ | Free tier | Auto | Serverless functions |
| **Render** | ⭐⭐⭐⭐ | Free tier | Manual | Simple Express servers |
| **Railway** | ⭐⭐⭐⭐ | Paid | Auto | Developer-friendly |
| **AWS Lambda** | ⭐⭐ | Pay-per-use | Auto | Enterprise/AWS users |
| **Fly.io** | ⭐⭐⭐ | Paid | Auto | Global edge network |

---

**Recommendation**: Start with **Vercel** - easiest setup, free tier, handles everything automatically.



