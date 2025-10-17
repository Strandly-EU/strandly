# 🔧 Complete Webhook Testing Guide for Localhost

This guide provides everything you need to test and monitor Clerk webhooks in your localhost environment.

## 🚀 Quick Start

### 1. Start Your API Server

```bash
# Start the API server with webhook support
npm run start:secure

# OR start both frontend and API
npm run start:dev
```

### 2. Test Webhook Status

```bash
# Check overall webhook health
npm run webhook:status

# Run comprehensive webhook tests
npm run webhook:test

# Monitor webhook activity in real-time
npm run webhook:monitor
```

## 📊 Available Testing Scripts

| Script | Command | Purpose |
|--------|---------|---------|
| **Status Check** | `npm run webhook:status` | Comprehensive health check |
| **Basic Tests** | `npm run webhook:test` | Run webhook functionality tests |
| **Real-time Monitor** | `npm run webhook:monitor` | Monitor webhook activity |
| **Setup Guide** | `npm run webhook:setup` | Initial setup verification |

## 🔍 Understanding the Test Results

### ✅ **Status Check Results**

When you run `npm run webhook:status`, you'll see:

```
📊 WEBHOOK STATUS CHECK
=======================

🔧 Checking Environment Variables...
   CLERK_WEBHOOK_SECRET: ✅
   VITE_DIRECTUS_URL: ✅
   DIRECTUS_TOKEN: ✅

🏥 Testing API Server Health...
✅ API Server is running
   Status: healthy
   Version: 1.0.0

🔗 Testing Webhook Endpoint...
✅ Webhook endpoint is accessible
   (Development mode - no signature verification)

🔐 Testing Webhook with Signature...
✅ Webhook with signature verification works
   Response: {"success":true,"event":"user.created"}

🗄️  Testing Directus Connectivity...
✅ Directus connection successful
   URL: https://strandly.onrender.com

📋 STATUS SUMMARY
==================
environment         : ✅ PASS
apiServer           : ✅ PASS
webhookEndpoint     : ✅ PASS
webhookSignature    : ✅ PASS
directus            : ✅ PASS

Overall Success Rate: 100.0% (5/5)
🎉 Your webhook setup is working well!
```

### 🎯 **What Each Test Checks**

1. **Environment Variables**: Verifies all required environment variables are set
2. **API Server Health**: Checks if the API server is running and responding
3. **Webhook Endpoint**: Tests if the webhook endpoint is accessible
4. **Signature Verification**: Tests webhook with proper Clerk signature
5. **Directus Connectivity**: Verifies connection to your Directus instance

## 🌐 Setting Up Production Webhooks

### Step 1: Install ngrok

```bash
# Install ngrok globally
npm install -g ngrok

# OR using Homebrew
brew install ngrok
```

### Step 2: Expose Localhost

```bash
# In a new terminal, expose port 3001
ngrok http 3001
```

You'll see output like:
```
Session Status                online
Account                       your-account@example.com
Version                       3.x.x
Region                        United States (us)
Latency                       -
Web Interface                 http://127.0.0.1:4040
Forwarding                    https://abc123.ngrok.io -> http://localhost:3001
```

**Copy the HTTPS URL** (e.g., `https://abc123.ngrok.io`)

### Step 3: Configure Clerk Webhook

1. **Go to Clerk Dashboard**: [https://dashboard.clerk.com](https://dashboard.clerk.com)
2. **Navigate to Webhooks**: Select your project → Webhooks
3. **Add Endpoint**: Click "Add Endpoint"
4. **Set Configuration**:
   - **Endpoint URL**: `https://abc123.ngrok.io/api/enhanced-clerk-webhook`
   - **Events**: Select these events:
     - `user.created`
     - `user.updated`
     - `user.deleted`
     - `session.created`
5. **Copy Webhook Secret**: Copy the webhook secret to your `.env` file

### Step 4: Update Environment Variables

Add to your `.env` file:
```bash
CLERK_WEBHOOK_SECRET=whsec_your_webhook_secret_here
```

## 🧪 Testing Webhook Events

### Test User Creation

```bash
# Run webhook tests
npm run webhook:test
```

This will test:
- `user.created` events
- `user.updated` events  
- `session.created` events

### Monitor Real-time Activity

```bash
# Start continuous monitoring
npm run webhook:monitor

# OR with custom interval (3 seconds)
node webhook-monitor.cjs continuous 3000
```

## 🔧 Troubleshooting

### Common Issues and Solutions

#### 1. **Webhook Not Receiving Requests**

**Symptoms**: No webhook events in logs
**Solutions**:
- Check if ngrok is running: `ngrok status`
- Verify webhook URL in Clerk Dashboard
- Check API server is running: `npm run webhook:status`

#### 2. **Signature Verification Errors**

**Symptoms**: `WebhookVerificationError` in logs
**Solutions**:
- Verify `CLERK_WEBHOOK_SECRET` in `.env`
- Check webhook secret in Clerk Dashboard
- Ensure webhook URL is correct

#### 3. **Directus Connection Errors**

**Symptoms**: `Directus connection failed` in status check
**Solutions**:
- Verify `VITE_DIRECTUS_URL` and `DIRECTUS_TOKEN`
- Check Directus instance is accessible
- Verify API token permissions

#### 4. **Data Not Being Created**

**Symptoms**: Webhook succeeds but no data in Directus
**Solutions**:
- Check Directus permissions for API token
- Verify collection names and field names
- Check webhook handler logs for errors

### Debug Mode

For local development, you can enable debug mode:

```bash
# Set development mode
export WEBHOOK_DEV_MODE=true
npm run start:secure

# OR run with development mode
WEBHOOK_DEV_MODE=true npm run start:secure
```

This bypasses signature verification for easier testing.

## 📈 Monitoring and Analytics

### Real-time Monitoring

The webhook monitor provides:
- **Success/Failure Rates**: Track webhook reliability
- **Response Times**: Monitor performance
- **Event Breakdown**: See which events are processed
- **Error Details**: Detailed error information

### Log Analysis

Check your API server logs for:
- Webhook event processing
- Database operations
- Error details
- Performance metrics

## 🚀 Production Deployment

### Environment Variables for Production

```bash
# Production environment
NODE_ENV=production
WEBHOOK_DEV_MODE=false
CLERK_WEBHOOK_SECRET=whsec_your_production_secret
VITE_DIRECTUS_URL=https://your-production-directus.com
DIRECTUS_TOKEN=your_production_token
```

### Security Considerations

1. **Use HTTPS**: Always use HTTPS for webhook endpoints
2. **Verify Signatures**: Never bypass signature verification in production
3. **Rate Limiting**: Implement rate limiting for webhook endpoints
4. **Error Handling**: Implement proper error handling and retries
5. **Monitoring**: Set up monitoring and alerting for webhook failures

## 📚 Additional Resources

- [Clerk Webhooks Documentation](https://clerk.com/docs/webhooks)
- [Svix Webhook Verification](https://docs.svix.com/receiving/verifying-payloads/overview)
- [Directus SDK Documentation](https://docs.directus.io/sdk/js/)
- [ngrok Documentation](https://ngrok.com/docs)

## 🎉 Success Checklist

- [ ] API server running on port 3001
- [ ] All environment variables configured
- [ ] Webhook endpoint accessible
- [ ] Signature verification working
- [ ] Directus connection successful
- [ ] ngrok tunnel configured
- [ ] Clerk webhook configured
- [ ] Real user signup tested

---

**Your webhook setup is now ready for production! 🚀**


