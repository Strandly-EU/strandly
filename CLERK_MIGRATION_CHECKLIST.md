# Clerk Production Migration Checklist

Quick reference checklist for migrating to production Clerk.

## ✅ Pre-Migration

- [ ] Create production Clerk application in dashboard
- [ ] Copy production publishable key (`pk_live_...`)
- [ ] Copy production secret key (`sk_live_...`) - keep secure
- [ ] Copy webhook secret (if using webhooks)
- [ ] Document current test keys (for rollback if needed)

## ✅ Configuration

- [ ] Add production domains to "Allowed Origins" in Clerk dashboard
- [ ] Configure redirect URLs:
  - [ ] Sign In: `https://app.strandlyeu.com/sign-in`
  - [ ] Sign Up: `https://app.strandlyeu.com/signup`
  - [ ] After Sign In: `https://app.strandlyeu.com/discovery`
  - [ ] After Sign Up: `https://app.strandlyeu.com/discovery`
- [ ] Configure webhooks (if needed):
  - [ ] Webhook URL: `https://your-api-domain.com/api/webhooks/clerk`
  - [ ] Events: `user.created`, `user.updated`, `user.deleted`
  - [ ] Copy webhook signing secret

## ✅ Environment Variables

### Development (`.env.local`)
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

### Production (Deployment Platform)
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
CLERK_SECRET_KEY=sk_live_...  # For API calls if needed
CLERK_WEBHOOK_SECRET=whsec_...  # If using webhooks
```

- [ ] Set production environment variables in deployment platform
- [ ] Verify variables are NOT committed to Git
- [ ] Test locally with production keys (authentication flows only)

## ✅ Code Updates

- [ ] Code updated (hardcoded test key removed) ✅ Already done
- [ ] Environment variable validation added ✅ Already done
- [ ] Key format validation added ✅ Already done

## ✅ Testing

- [ ] Test sign up flow
- [ ] Test sign in flow
- [ ] Test user profile creation
- [ ] Test stylist account creation
- [ ] Test client account creation
- [ ] Test redirects
- [ ] Test Google OAuth (if enabled)
- [ ] Test webhook deliveries (if configured)
- [ ] Verify no console errors

## ✅ Deployment

- [ ] Build passes with production keys
- [ ] Deploy to production
- [ ] Verify Clerk is working in production
- [ ] Check webhook deliveries in Clerk dashboard
- [ ] Monitor error logs

## ✅ Post-Migration

- [ ] Document production keys location (securely)
- [ ] Update team documentation
- [ ] Set up monitoring/alerts
- [ ] Document rollback procedure
- [ ] Schedule key rotation (if applicable)

## 🔄 Rollback (if needed)

- [ ] Revert environment variables to test keys
- [ ] Redeploy
- [ ] Verify rollback successful
- [ ] Document issues encountered

---

**Migration Date**: _______________
**Completed By**: _______________



