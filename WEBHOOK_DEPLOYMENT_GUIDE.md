# Clerk Webhook Deployment Guide

## 🎯 **Current Setup**
- **Local webhook**: Running on ngrok (localhost:3001)
- **Production app**: https://strandly-app.onrender.com/
- **Database**: Directus on https://strandly.onrender.com/

## ✅ **ngrok for Development (Current)**
Your current setup works well for development and testing:

```bash
# Start ngrok
ngrok http 3001

# Configure Clerk webhook URL
https://abc123.ngrok.io/api/enhanced-clerk-webhook
```

## 🚀 **Production Deployment Options**

### **Option 1: Deploy to Render (Recommended)**
Deploy your webhook as a separate service on Render:

1. **Create new Render service**:
   - Connect your GitHub repo
   - Build command: `npm install`
   - Start command: `node api/enhanced-clerk-webhook.js`
   - Port: 10000

2. **Environment variables**:
   ```env
   CLERK_WEBHOOK_SECRET=whsec_...
   VITE_DIRECTUS_URL=https://strandly.onrender.com
   DIRECTUS_TOKEN=hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN
   NODE_ENV=production
   ```

3. **Update Clerk webhook URL**:
   ```
   https://your-webhook-service.onrender.com/api/enhanced-clerk-webhook
   ```

### **Option 2: Deploy to Vercel**
Deploy as a Vercel serverless function:

1. **Create `vercel.json`**:
   ```json
   {
     "functions": {
       "api/enhanced-clerk-webhook.js": {
         "runtime": "nodejs18.x"
       }
     }
   }
   ```

2. **Deploy**:
   ```bash
   vercel --prod
   ```

3. **Update Clerk webhook URL**:
   ```
   https://your-app.vercel.app/api/enhanced-clerk-webhook
   ```

### **Option 3: Deploy to Railway**
Deploy as a Railway service:

1. **Create `railway.json`**:
   ```json
   {
     "build": {
       "builder": "NIXPACKS"
     },
     "deploy": {
       "startCommand": "node api/enhanced-clerk-webhook.js",
       "restartPolicyType": "ON_FAILURE"
     }
   }
   ```

2. **Deploy and get URL**:
   ```
   https://your-app.railway.app/api/enhanced-clerk-webhook
   ```

## 🔧 **Webhook Service Setup**

Create a standalone webhook service:

### **1. Create `webhook-server.js`**:
```javascript
const express = require('express');
const { Webhook } = require('svix');
const { createDirectus, rest, createItem, updateItem, readItems, staticToken } = require('@directus/sdk');

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Directus
const directus = createDirectus(process.env.VITE_DIRECTUS_URL)
  .with(rest())
  .with(staticToken(process.env.DIRECTUS_TOKEN));

// Middleware
app.use(express.raw({ type: 'application/json' }));

// Webhook endpoint
app.post('/api/enhanced-clerk-webhook', async (req, res) => {
  try {
    const webhookHandler = require('./enhanced-clerk-webhook.js');
    await webhookHandler(req, res);
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Failed to process webhook.' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Webhook server running on port ${PORT}`);
});
```

### **2. Update `package.json`**:
```json
{
  "scripts": {
    "webhook": "node webhook-server.js",
    "webhook:dev": "nodemon webhook-server.js"
  }
}
```

## 🧪 **Testing Your Webhook**

### **1. Test with ngrok (Development)**:
```bash
# Start webhook server
npm run webhook

# Start ngrok
ngrok http 3001

# Test webhook
curl -X POST https://your-ngrok-url.ngrok.io/api/enhanced-clerk-webhook \
  -H "Content-Type: application/json" \
  -d '{"test": "webhook"}'
```

### **2. Test with production webhook**:
```bash
# Test production webhook
curl -X POST https://your-webhook-service.onrender.com/api/enhanced-clerk-webhook \
  -H "Content-Type: application/json" \
  -d '{"test": "webhook"}'
```

## 📊 **Monitoring & Logs**

### **1. Add logging**:
```javascript
// Add to webhook handler
console.log(`[${new Date().toISOString()}] Webhook received:`, {
  type: evt.type,
  userId: evt.data.id,
  timestamp: new Date().toISOString()
});
```

### **2. Add error tracking**:
```javascript
// Add error tracking
try {
  // webhook processing
} catch (error) {
  console.error('Webhook error:', {
    error: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString()
  });
  // Send to error tracking service
}
```

## 🔒 **Security Considerations**

### **1. Webhook Secret Verification**:
```javascript
const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
if (!WEBHOOK_SECRET) {
  throw new Error('CLERK_WEBHOOK_SECRET is required');
}
```

### **2. Rate Limiting**:
```javascript
const rateLimit = require('express-rate-limit');

const webhookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/api/enhanced-clerk-webhook', webhookLimiter);
```

### **3. IP Whitelisting** (if needed):
```javascript
const allowedIPs = ['52.0.0.0/8', '54.0.0.0/8']; // Clerk IPs

app.use('/api/enhanced-clerk-webhook', (req, res, next) => {
  const clientIP = req.ip;
  if (!allowedIPs.some(ip => clientIP.startsWith(ip))) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
});
```

## 🎯 **Recommendation**

For production, I recommend:

1. **Keep ngrok for development** - it's perfect for testing
2. **Deploy webhook to Render** - same platform as your main app
3. **Use environment variables** - keep secrets secure
4. **Add monitoring** - track webhook performance
5. **Test thoroughly** - ensure webhook works with production events

This setup will give you:
- ✅ Reliable webhook processing
- ✅ No dependency on local machine
- ✅ Better performance and uptime
- ✅ Easier debugging and monitoring
