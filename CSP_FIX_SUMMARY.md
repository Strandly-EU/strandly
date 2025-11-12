# Content Security Policy (CSP) Fix Summary

## ✅ Issues Fixed

### Issue 1: CSP Blocking Stripe Server Requests

**Error**: 
```
Connecting to 'https://stripe-server.sliplane.app//api/connect/account-status/607' violates the following Content Security Policy directive: "connect-src ..."
```

**Root Cause**: 
- The `connect-src` directive in the CSP policy didn't include `https://stripe-server.sliplane.app`
- This blocked all API requests to the Stripe server

**Fix**: 
- Added `https://stripe-server.sliplane.app` to `connect-src` directive
- Added `https://*.sliplane.app` to allow any Sliplane subdomain

**File Modified**: `strandly/index.html`

**Change**:
```html
<!-- Before -->
connect-src 'self' ... https://api.stripe.com https://*.stripe.com;

<!-- After -->
connect-src 'self' ... https://stripe-server.sliplane.app https://*.sliplane.app ... https://api.stripe.com https://*.stripe.com;
```

---

### Issue 2: Double Slash in URL

**Error**: 
```
https://stripe-server.sliplane.app//api/connect/account-status/607
```

**Root Cause**: 
- If `VITE_STRIPE_SERVER_URL` has a trailing slash, it creates double slashes when concatenating with `/api/...`

**Fix**: 
- Added URL normalization function to remove trailing slashes
- Applied to all Stripe server client files

**Files Modified**:
1. `strandly/src/lib/stripe-connect-client.ts`
2. `strandly/src/lib/stripe-server-client.ts`
3. `strandly/src/lib/stripe/config.ts`

**Change**:
```typescript
// Before
const STRIPE_SERVER_URL = import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe-server.sliplane.app';

// After
const getStripeServerUrl = () => {
  const url = import.meta.env.VITE_STRIPE_SERVER_URL || 'https://stripe-server.sliplane.app';
  return url.replace(/\/+$/, ''); // Remove trailing slashes
};

const STRIPE_SERVER_URL = getStripeServerUrl();
```

---

## 🔧 Files Modified

### 1. `strandly/index.html`
- **Change**: Updated CSP `connect-src` directive
- **Added**: `https://stripe-server.sliplane.app` and `https://*.sliplane.app`

### 2. `strandly/src/lib/stripe-connect-client.ts`
- **Change**: Added URL normalization to remove trailing slashes
- **Impact**: Prevents double slashes in API URLs

### 3. `strandly/src/lib/stripe-server-client.ts`
- **Change**: Added URL normalization to remove trailing slashes
- **Impact**: Prevents double slashes in API URLs

### 4. `strandly/src/lib/stripe/config.ts`
- **Change**: Added URL normalization to remove trailing slashes
- **Impact**: Prevents double slashes in API URLs

---

## ✅ Verification

### CSP Policy

The updated `connect-src` directive now includes:
- ✅ `https://stripe-server.sliplane.app` (specific Stripe server)
- ✅ `https://*.sliplane.app` (all Sliplane subdomains)
- ✅ `https://api.stripe.com` (Stripe API)
- ✅ `https://*.stripe.com` (all Stripe domains)

### URL Normalization

All Stripe server URLs are now normalized:
- ✅ Trailing slashes removed
- ✅ Prevents double slashes
- ✅ Consistent URL format

---

## 🧪 Testing

### Test CSP Fix

1. **Open Browser Console**
2. **Navigate to Billing Setup**
3. **Click "Create Billing Account"**
4. **Verify**: No CSP errors in console
5. **Verify**: API request succeeds

### Test URL Fix

1. **Check Network Tab**
2. **Verify**: URL is `https://stripe-server.sliplane.app/api/connect/create-account`
3. **Verify**: No double slashes (`//`)

---

## 📋 Updated CSP Policy

### connect-src Directive

```
connect-src 'self' 
  https://api.strandlyeu.com 
  https://backend-strandly.sliplane.app 
  https://stripe-server.sliplane.app 
  https://*.sliplane.app 
  https://strandly.onrender.com 
  https://api.clerk.dev 
  https://*.clerk.accounts.dev 
  https://clerk.strandlyeu.com 
  https://*.clerk.strandlyeu.com 
  https://clerk-telemetry.com 
  https://maps.googleapis.com 
  https://maps.gstatic.com 
  https://apis.google.com 
  https://*.googleapis.com 
  https://webhooks.strandlyeu.com 
  https://api.stripe.com 
  https://*.stripe.com
```

---

## 🎉 Status

### Issues Fixed
- ✅ CSP blocking Stripe server requests
- ✅ Double slash in URL construction
- ✅ URL normalization

### Ready for Testing
- ✅ CSP policy updated
- ✅ URL normalization implemented
- ✅ All client files updated

---

## 🚀 Next Steps

1. **Deploy Changes**
   - Commit and push changes
   - Deploy to Sliplane

2. **Test Billing Setup**
   - Navigate to Billing & Payouts
   - Click "Create Billing Account"
   - Verify no CSP errors
   - Verify API request succeeds

3. **Test Payment Flow**
   - Create a booking
   - Proceed to checkout
   - Verify payment intent creation
   - Verify no CSP errors

---

**Last Updated**: 2025-11-12
**Status**: ✅ CSP Issues Fixed

