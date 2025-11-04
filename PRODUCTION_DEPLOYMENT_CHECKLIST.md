# ✅ Production Deployment Checklist

## 🎯 Remove "Development Mode" Badge

The "Development mode" indicator appears when Clerk detects a **test key** (`pk_test_...`). To remove it:

### ✅ Step 1: Verify Production Key

Your production Clerk key:
```
pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
```

### ✅ Step 2: Set Environment Variable

**For Sliplane:**
1. Go to Sliplane Dashboard → Your Project → Environment Variables
2. Set: `VITE_CLERK_PUBLISHABLE_KEY` = `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k`

**For Local Build:**
Create `.env.production` file:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
```

### ✅ Step 3: Rebuild Application

```bash
# For Sliplane deployment
npm run build:sliplane

# Or regular build (will use production key)
npm run build
```

### ✅ Step 4: Verify Build

Check the built files to ensure production key is used:

```bash
# After build, check dist/index.html or dist/assets/*.js
# Search for "pk_live_" - should find your production key
grep -r "pk_live_" dist/
```

If you see `pk_test_` instead, the environment variable wasn't set correctly.

### ✅ Step 5: Deploy

Deploy the built `dist/` folder to your hosting platform.

## 🔍 Verification Steps

### 1. Check Browser Console
After deployment, open browser console and look for:
```
✅ Clerk Production Mode: Using production key
```

If you see:
```
⚠️ Clerk Development Mode: Using test key
```
Then the production key isn't being used.

### 2. Check Clerk Dashboard
1. Go to https://dashboard.clerk.com
2. Select your **Production** application
3. Go to **Settings** → **Allowed Origins**
4. Verify your production domain is listed:
   - `https://app.strandlyeu.com`
   - `https://strandlyeu.com`
   - Any other production domains

### 3. Test Authentication
1. Go to your production site
2. Click "Sign up" or "Sign in"
3. Check the Clerk UI:
   - ✅ Should NOT show "Development mode" badge
   - ✅ Should show "Secured by Clerk" (without development badge)
   - ✅ Should use production Clerk instance

## 🚨 Troubleshooting

### Issue: Still seeing "Development mode"

**Possible causes:**
1. **Environment variable not set** → Set `VITE_CLERK_PUBLISHABLE_KEY` in deployment platform
2. **Old build deployed** → Rebuild with production key
3. **Browser cache** → Clear cache and hard refresh (Cmd+Shift+R / Ctrl+Shift+R)
4. **Wrong environment variable** → Check variable name is exactly `VITE_CLERK_PUBLISHABLE_KEY`

**Solution:**
```bash
# 1. Set environment variable
export VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k

# 2. Rebuild
npm run build

# 3. Verify key is in build
grep -r "pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k" dist/

# 4. Deploy
```

### Issue: "Development mode" appears in local dev

**This is normal!** 
- Local development can use test keys (`pk_test_...`)
- Production builds use production keys (`pk_live_...`)
- The badge only appears when using test keys

**To test with production key locally:**
```bash
# Create .env.local
echo "VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k" > .env.local

# Restart dev server
npm run dev
```

⚠️ **Warning**: Only test authentication flows with production keys locally. Don't create real user accounts.

## ✅ Final Checklist

- [ ] Production Clerk key obtained: `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k`
- [ ] Environment variable set in deployment platform
- [ ] Application rebuilt with production key
- [ ] Verified key in built files (`grep pk_live_ dist/`)
- [ ] Deployed to production
- [ ] Tested sign up/sign in in production
- [ ] "Development mode" badge is gone ✅
- [ ] Clerk dashboard has production domain in allowed origins
- [ ] Webhooks configured (if using)
- [ ] All environment variables set in production

## 📊 Production vs Development

| Feature | Development | Production |
|---------|------------|------------|
| **Clerk Key** | `pk_test_...` | `pk_live_...` |
| **Badge** | "Development mode" | No badge (or "Production") |
| **Instance** | Test instance | Production instance |
| **Users** | Test users | Real users |
| **Webhooks** | Optional | Required for production |
| **Domain** | localhost / dev domains | Production domains |

---

**Status**: Ready for production deployment! 🚀

After completing these steps, your application will run in production mode with no "Development mode" badge.



