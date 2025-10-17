# 🔧 Webhook Setup for Localhost Development

This guide will help you set up and test Clerk webhooks in your localhost environment.

## 📋 Prerequisites

1. **Node.js** (v16 or higher)
2. **ngrok** (for exposing localhost to the internet)
3. **Clerk account** with webhook access
4. **Directus instance** running and accessible

## 🚀 Quick Start

### 1. Environment Setup

Make sure your `.env` file contains:

```bash
CLERK_WEBHOOK_SECRET=your_webhook_secret_here
VITE_DIRECTUS_URL=https://your-directus-instance.com
DIRECTUS_TOKEN=your_directus_token_here
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Start Your API Server

```bash
# Start the API server (runs on port 3001)
npm run start:secure

# OR start both frontend and API
npm run start:dev
```

### 4. Test Webhook Locally

```bash
# Run basic webhook tests
node test-webhook-setup.js

# Run comprehensive webhook tests
node test-webhook-real.js

# Monitor webhook activity
node webhook-monitor.js
```

## 🌐 Exposing Localhost to the Internet

### Option 1: Using ngrok (Recommended)

1. **Install ngrok:**
   ```bash
   npm install -g ngrok
   # OR
   brew install ngrok
   ```

2. **Start ngrok tunnel:**
   ```bash
   ngrok http 3001
   ```

3. **Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

### Option 2: Using other tunneling services

- **Cloudflare Tunnel**
- **localtunnel**
- **serveo**

## ⚙️ Configure Clerk Webhook

1. **Go to Clerk Dashboard:**
   - Visit [https://dashboard.clerk.com](https://dashboard.clerk.com)
   - Navigate to your project

2. **Create Webhook:**
   - Go to **Webhooks** section
   - Click **Add Endpoint**
   - Set endpoint URL: `https://your-ngrok-url.ngrok.io/api/enhanced-clerk-webhook`
   - Select events:
     - `user.created`
     - `user.updated`
     - `user.deleted`
     - `session.created`

3. **Copy Webhook Secret:**
   - Copy the webhook secret
   - Add it to your `.env` file as `CLERK_WEBHOOK_SECRET`

## 🧪 Testing Your Webhook

### Basic Health Check

```bash
# Test if webhook endpoint is accessible
curl -X GET http://localhost:3001/api/enhanced-clerk-webhook
# Should return: 405 Method Not Allowed (this is expected)
```

### Comprehensive Testing

```bash
# Run all webhook tests
node test-webhook-real.js

# Monitor webhook activity in real-time
node webhook-monitor.js continuous

# Run a single test batch
node webhook-monitor.js batch
```

### Manual Testing

1. **Create a test user** in your app
2. **Check the webhook logs** in your terminal
3. **Verify data creation** in your Directus instance

## 📊 Monitoring and Debugging

### Real-time Monitoring

```bash
# Start continuous monitoring
node webhook-monitor.js continuous 3000
```

This will:
- Send test webhooks every 3 seconds
- Display success/failure rates
- Show response times
- Track error details

### Debugging Common Issues

#### 1. Webhook Not Receiving Requests

**Check:**
- Is your API server running on port 3001?
- Is ngrok tunnel active?
- Is the webhook URL correct in Clerk Dashboard?

**Solution:**
```bash
# Check if API server is running
curl http://localhost:3001/health

# Check ngrok status
ngrok status
```

#### 2. 403 Forbidden Errors

**Check:**
- Is `CLERK_WEBHOOK_SECRET` set correctly?
- Is the webhook secret in Clerk Dashboard correct?

**Solution:**
```bash
# Verify environment variables
node -e "console.log(process.env.CLERK_WEBHOOK_SECRET)"
```

#### 3. 500 Internal Server Errors

**Check:**
- Are Directus credentials correct?
- Is Directus instance accessible?
- Check API server logs for detailed error messages

**Solution:**
```bash
# Test Directus connection
curl -H "Authorization: Bearer $DIRECTUS_TOKEN" $VITE_DIRECTUS_URL/items/user_profiles
```

#### 4. Data Not Being Created

**Check:**
- Are the webhook handlers working correctly?
- Check Directus permissions for the API token
- Verify collection names and field names

**Solution:**
```bash
# Check webhook logs
tail -f logs/webhook.log

# Test webhook with verbose output
node test-webhook-real.js
```

## 🔍 Webhook Event Details

### user.created Event

**Triggers when:** A new user signs up
**Creates:**
- Entry in `user_profiles` collection
- Entry in `stylist_profiles` or `client_profiles` collection
- Default business hours (for stylists)

### user.updated Event

**Triggers when:** User profile is updated
**Updates:**
- User profile data
- Stylist/client profile data

### user.deleted Event

**Triggers when:** User account is deleted
**Actions:**
- Soft deletes user profile
- Soft deletes associated profiles

### session.created Event

**Triggers when:** User logs in
**Updates:**
- Last login timestamp
- Session tracking data

## 📈 Performance Monitoring

### Response Time Monitoring

The webhook monitor tracks:
- Average response time
- Success/failure rates
- Event type breakdown
- Error details

### Optimization Tips

1. **Database Indexing:** Ensure proper indexes on `clerk_user_id` fields
2. **Connection Pooling:** Use connection pooling for Directus
3. **Error Handling:** Implement proper error handling and retries
4. **Logging:** Use structured logging for better debugging

## 🚨 Troubleshooting

### Common Error Messages

| Error | Cause | Solution |
|-------|-------|----------|
| `Method Not Allowed` | GET request to webhook | Use POST requests only |
| `No svix headers` | Missing webhook headers | Check Clerk webhook configuration |
| `Webhook verification failed` | Invalid signature | Verify webhook secret |
| `User not found` | User doesn't exist in Directus | Check user creation flow |
| `Permission denied` | API token lacks permissions | Update Directus token permissions |

### Getting Help

1. **Check logs:** Look at API server console output
2. **Test endpoints:** Use the provided test scripts
3. **Verify configuration:** Double-check all environment variables
4. **Monitor activity:** Use the webhook monitor for real-time feedback

## 📚 Additional Resources

- [Clerk Webhooks Documentation](https://clerk.com/docs/webhooks)
- [Svix Webhook Verification](https://docs.svix.com/receiving/verifying-payloads/overview)
- [Directus SDK Documentation](https://docs.directus.io/sdk/js/)
- [ngrok Documentation](https://ngrok.com/docs)

---

**Happy webhook testing! 🎉**


