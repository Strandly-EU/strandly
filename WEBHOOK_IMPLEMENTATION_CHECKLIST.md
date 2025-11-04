# Clerk Webhook Implementation Checklist

Complete checklist for implementing Clerk webhooks in production.

## ✅ Phase 1: Setup & Configuration

### Clerk Dashboard
- [ ] Access production Clerk instance
- [ ] Navigate to **Webhooks** section
- [ ] Click **Add Endpoint**
- [ ] Configure webhook:
  - [ ] **URL**: Set to your deployment URL (see deployment options)
  - [ ] **Events**: Subscribe to:
    - [ ] `user.created`
    - [ ] `user.updated`
    - [ ] `user.deleted`
- [ ] Copy **Signing Secret** (`whsec_...`)
- [ ] Save webhook endpoint

### Environment Variables
- [ ] Set `CLERK_WEBHOOK_SECRET` in deployment platform
- [ ] Set `VITE_DIRECTUS_URL` (or `DIRECTUS_URL`)
- [ ] Set `VITE_DIRECTUS_TOKEN` (or `DIRECTUS_TOKEN`)
- [ ] Verify Directus token has **write permissions**

### Directus Permissions
- [ ] Verify token can create `user_profiles`
- [ ] Verify token can create `stylist_profiles`
- [ ] Verify token can create `client_profiles`
- [ ] Verify token can update these collections
- [ ] Test token manually with Directus API

## ✅ Phase 2: Deployment

### Choose Platform (Pick One)

**Option A: Vercel (Recommended)**
- [ ] Install Vercel CLI: `npm i -g vercel`
- [ ] Login: `vercel login`
- [ ] Configure `vercel.json` (already created)
- [ ] Set environment variables in Vercel dashboard
- [ ] Deploy: `vercel --prod`
- [ ] Update Clerk webhook URL to Vercel endpoint

**Option B: Render.com**
- [ ] Create new Web Service
- [ ] Connect GitHub repository
- [ ] Set root directory: `strandly/server`
- [ ] Set build command: `npm install`
- [ ] Set start command: `node express-webhook-server.ts`
- [ ] Configure `render.yaml` (see WEBHOOK_DEPLOYMENT_OPTIONS.md)
- [ ] Set environment variables
- [ ] Deploy
- [ ] Update Clerk webhook URL

**Option C: Railway.app**
- [ ] Create new project
- [ ] Connect repository
- [ ] Set start command
- [ ] Add environment variables
- [ ] Deploy
- [ ] Update Clerk webhook URL

## ✅ Phase 3: Testing

### Local Testing (Optional but Recommended)
- [ ] Install dependencies: `npm install express svix`
- [ ] Start ngrok: `ngrok http 3001`
- [ ] Set environment variables locally
- [ ] Start webhook server: `node server/express-webhook-server.ts`
- [ ] Update Clerk webhook URL temporarily to ngrok URL
- [ ] Create test user in app
- [ ] Verify webhook received locally
- [ ] Check user created in Directus
- [ ] Revert Clerk webhook URL to production

### Production Testing
- [ ] Create test user in production app
- [ ] Check webhook delivery in Clerk Dashboard → **Recent Deliveries**
  - [ ] Status code: 200 ✅
  - [ ] Response: `"Webhook received"`
  - [ ] No errors in delivery logs
- [ ] Verify user in Directus:
  - [ ] Check `user_profiles` collection
  - [ ] Verify `clerk_user_id` matches Clerk user ID
  - [ ] Verify `user_type` is correct
  - [ ] Check role-specific profile created (stylist/client)
- [ ] Update test user profile
- [ ] Verify `user.updated` webhook works
- [ ] Check user updated in Directus

## ✅ Phase 4: Monitoring & Alerts

### Setup Monitoring
- [ ] Configure logging for webhook handler
- [ ] Set up error tracking (Sentry, LogRocket, etc.)
- [ ] Monitor webhook delivery success rate
- [ ] Set up alerts for:
  - [ ] Failed webhook deliveries (status != 200)
  - [ ] Repeated failures
  - [ ] Directus API errors

### Clerk Dashboard Monitoring
- [ ] Check **Recent Deliveries** regularly
- [ ] Review failed deliveries
- [ ] Check delivery latency
- [ ] Monitor retry attempts

### Server Logs
- [ ] Monitor for verification failures
- [ ] Monitor for Directus API errors
- [ ] Track processing times
- [ ] Monitor for timeouts

## ✅ Phase 5: Error Handling & Recovery

### Webhook Verification Errors
- [ ] Test with invalid signature
- [ ] Verify proper error response (400)
- [ ] Check logs for verification failures

### Directus API Errors
- [ ] Test with invalid Directus token
- [ ] Test with missing permissions
- [ ] Verify error handling and logging
- [ ] Check retry logic

### Network/Timeout Errors
- [ ] Test with slow Directus response
- [ ] Verify timeout handling
- [ ] Check retry mechanism

## ✅ Phase 6: User Type Detection

### Verify User Type Logic
- [ ] Test stylist signup (userType = 'stylist')
- [ ] Test client signup (userType = 'client')
- [ ] Test default fallback (no userType)
- [ ] Verify correct profile created based on type

### Setting User Type
- [ ] Document how to set `userType` during signup
- [ ] Verify `publicMetadata.userType` is used
- [ ] Test metadata is passed correctly

## ✅ Phase 7: Production Readiness

### Security
- [ ] Webhook secret is secure (not in code)
- [ ] Directus token has minimal required permissions
- [ ] HTTPS enabled for webhook endpoint
- [ ] Rate limiting configured (if applicable)
- [ ] Input validation in place

### Performance
- [ ] Response time < 5 seconds (Clerk timeout)
- [ ] Can handle concurrent webhooks
- [ ] No memory leaks
- [ ] Proper error recovery

### Documentation
- [ ] Webhook URL documented
- [ ] Environment variables documented
- [ ] Deployment process documented
- [ ] Troubleshooting guide available

## 🔍 Troubleshooting Common Issues

### Issue: Webhook Not Receiving Events
**Check**:
- [ ] Webhook URL is publicly accessible
- [ ] Events are subscribed in Clerk dashboard
- [ ] URL is correct (no typos)
- [ ] DNS/SSL properly configured

### Issue: "Error verifying webhook"
**Check**:
- [ ] `CLERK_WEBHOOK_SECRET` matches Clerk dashboard
- [ ] Secret starts with `whsec_`
- [ ] No extra spaces/newlines in secret
- [ ] Request body is raw (not parsed) for Express

### Issue: "User not found in Directus"
**Check**:
- [ ] Directus token is valid
- [ ] Token has write permissions
- [ ] Collection names are correct
- [ ] Webhook handler is creating user correctly

### Issue: "Directus API error"
**Check**:
- [ ] Directus URL is correct
- [ ] Token has write permissions
- [ ] Collections exist in Directus
- [ ] Required fields are provided
- [ ] Check Directus logs for specific error

## 📊 Success Metrics

Track these to ensure webhooks are working:
- **Webhook Success Rate**: > 99%
- **Average Response Time**: < 2 seconds
- **User Sync Success**: All users synced within 5 minutes
- **Error Rate**: < 1%

## 📝 Post-Implementation

### Documentation Updates
- [ ] Update README with webhook info
- [ ] Document webhook endpoint URL
- [ ] Document deployment process
- [ ] Document troubleshooting steps

### Team Communication
- [ ] Inform team about webhook setup
- [ ] Share webhook URL and monitoring dashboard
- [ ] Document how to test webhooks
- [ ] Create runbook for common issues

---

**Implementation Date**: _______________  
**Webhook URL**: _______________  
**Platform**: _______________  
**Status**: _______________



