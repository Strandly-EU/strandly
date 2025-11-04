# Clerk Production Migration Guide

This guide will help you migrate from your development Clerk instance to a production instance.

## 📋 Prerequisites

- Access to [Clerk Dashboard](https://dashboard.clerk.com)
- Your production domain configured
- Access to your deployment environment variables

## 🔄 Step-by-Step Migration Process

### Step 1: Create Production Clerk Instance

1. **Go to Clerk Dashboard**
   - Navigate to https://dashboard.clerk.com
   - Sign in with your account

2. **Create New Application (or Switch to Production Mode)**
   - Click "Create Application" or select your existing app
   - If creating new: Choose "Production" environment
   - If existing: Switch to "Production" mode in settings

3. **Copy Production Keys**
   - Go to **API Keys** section
   - Copy your **Publishable Key** (starts with `pk_live_...`)
   - Copy your **Secret Key** (starts with `sk_live_...`) - keep this secure!
   - Copy your **Webhook Secret** (if using webhooks)

### Step 2: Configure Production Settings

#### Allowed Origins
1. Go to **Settings** → **Allowed Origins**
2. Add your production domains:
   - `https://app.strandlyeu.com`
   - `https://strandlyeu.com`
   - `https://www.strandlyeu.com`
   - Any other production domains

#### Redirect URLs
1. Go to **Settings** → **Redirects**
2. Add production redirect URLs:
   - After Sign In: `https://app.strandlyeu.com/discovery`
   - After Sign Up: `https://app.strandlyeu.com/discovery`
   - Sign In URL: `https://app.strandlyeu.com/sign-in`
   - Sign Up URL: `https://app.strandlyeu.com/signup`

#### Webhooks (if configured)
1. Go to **Webhooks** section
2. Create or update webhook endpoint:
   - URL: `https://your-api-domain.com/api/webhooks/clerk`
   - Events to subscribe:
     - `user.created`
     - `user.updated`
     - `user.deleted`
   - Copy the webhook signing secret

### Step 3: Update Environment Variables

#### Development (.env.local)
```env
# Development Clerk keys (test mode)
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

#### Production (Your deployment platform)
Update your production environment variables:

**For Sliplane/Render/Vercel/Netlify:**
```env
# Production Clerk keys
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...
CLERK_WEBHOOK_SECRET=whsec_...  # If using webhooks
```

**Important:** 
- Never commit production keys to Git
- Use your deployment platform's environment variable settings
- Different keys for dev/staging/production

### Step 4: Update Code

The code has been updated to:
1. ✅ Remove hardcoded test key fallback
2. ✅ Require environment variable (will error if missing)
3. ✅ Support production keys automatically

### Step 5: Test Migration

#### Before Deploying to Production

1. **Local Testing with Production Keys**
   ```bash
   # Create .env.local with production keys for testing
   VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
   ```
   
   ⚠️ **Warning**: Only test authentication flows. Don't test with real user data in local dev.

2. **Test Checklist**
   - [ ] Sign up flow works
   - [ ] Sign in flow works
   - [ ] User profile creation
   - [ ] Redirects work correctly
   - [ ] Stylist account creation
   - [ ] Client account creation
   - [ ] Google OAuth (if enabled)
   - [ ] Email verification (if enabled)

#### Production Deployment

1. **Deploy with Production Keys**
   ```bash
   # Set environment variables in your deployment platform
   # Then deploy
   npm run build
   ```

2. **Verify Deployment**
   - Check browser console for Clerk errors
   - Test sign up/sign in flows
   - Verify redirects work
   - Check webhook deliveries (if configured)

### Step 6: Data Migration (if needed)

If you have existing users in your test instance:

1. **Export Test Data** (optional)
   - Export user IDs from Directus
   - Note: Clerk user IDs are different between instances

2. **Update Directus Records**
   - Update `clerk_user_id` references if migrating users
   - Or start fresh with production instance

3. **User Communication**
   - Inform users they need to recreate accounts
   - Provide clear instructions

## 🔐 Security Checklist

- [ ] Production keys are never committed to Git
- [ ] Environment variables secured in deployment platform
- [ ] Webhook secrets properly configured
- [ ] Allowed origins limited to production domains
- [ ] CORS properly configured
- [ ] HTTPS enabled for all production URLs
- [ ] Rate limiting configured (if needed)

## 🐛 Troubleshooting

### Issue: "Invalid publishable key"
- Check environment variable name: `VITE_CLERK_PUBLISHABLE_KEY`
- Verify key starts with `pk_live_` (production) or `pk_test_` (dev)
- Check for typos or extra spaces

### Issue: Redirects not working
- Verify redirect URLs in Clerk dashboard match your app URLs
- Check that `signInFallbackRedirectUrl` and `signUpFallbackRedirectUrl` are correct
- Ensure URLs use `https://` in production

### Issue: Users not syncing with Directus
- Check webhook configuration
- Verify webhook secret matches
- Check webhook endpoint is accessible
- Review webhook delivery logs in Clerk dashboard

### Issue: CORS errors
- Add production domain to Clerk "Allowed Origins"
- Check CSP headers (Clerk domains should be allowed)
- Verify `connect-src` includes Clerk domains

## 📝 Post-Migration

1. **Monitor Errors**
   - Check browser console for Clerk errors
   - Review webhook delivery failures
   - Monitor authentication success/failure rates

2. **Update Documentation**
   - Document production keys location (securely)
   - Update team members on new keys
   - Document webhook endpoints

3. **Backup Keys**
   - Store production keys securely (password manager)
   - Document key rotation procedures
   - Set up alerts for key expiration (if applicable)

## 🔄 Rollback Plan

If issues occur:

1. **Revert Environment Variables**
   - Change back to test keys temporarily
   - Redeploy

2. **Check Clerk Dashboard**
   - Verify application status
   - Check for service outages
   - Review error logs

3. **Contact Support**
   - Clerk Support: https://clerk.com/support
   - Check Clerk status: https://status.clerk.com

## 📚 Additional Resources

- [Clerk Documentation](https://clerk.com/docs)
- [Clerk React SDK](https://clerk.com/docs/references/react/overview)
- [Clerk Production Best Practices](https://clerk.com/docs/deployments/overview)
- [Clerk Webhooks Guide](https://clerk.com/docs/integrations/webhooks/overview)

---

**Migration Date**: _______________
**Migrated By**: _______________
**Production Domain**: _______________



