# 🔍 Debug Clerk Sign In/Sign Up Issues

## 🔎 Quick Debugging Steps

### Step 1: Check Browser Console

Open browser console (F12) and look for:

**✅ Good signs:**
```
✅ Clerk Production Mode: Using production key
```

**❌ Error signs:**
```
⚠️ VITE_CLERK_PUBLISHABLE_KEY is required
⚠️ Clerk Development Mode: Using test key
Failed to download latest ClerkJS
```

### Step 2: Verify Clerk Key is Loading

In browser console, run:
```javascript
console.log('Clerk Key:', import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)
```

**Expected**: `pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k` or `pk_test_...`

**If undefined/null**: Environment variable not set correctly

### Step 3: Check Component Rendering

1. Navigate to: `http://localhost:8083/sign-in`
2. Open browser DevTools → Elements/Inspector
3. Look for:
   - `<div id="clerk-*">` elements
   - Elements with `clerk-*` classes
   - Any Clerk component markup

### Step 4: Check Network Tab

Look for requests to:
- `https://*.clerk.accounts.dev/*`
- `https://js.clerk.dev/*`

If these fail, Clerk can't load.

## 🚨 Common Issues & Fixes

### Issue 1: Key Not Defined

**Symptom**: Browser console shows "VITE_CLERK_PUBLISHABLE_KEY is required"

**Fix**:
1. Check `.env.local` or `.env` file exists
2. Ensure key is set: `VITE_CLERK_PUBLISHABLE_KEY=pk_live_...`
3. Restart dev server: `npm run dev`

### Issue 2: Clerk Components Not Rendering

**Symptom**: Page loads but no sign-in form appears

**Check**:
1. Browser console for Clerk errors
2. Network tab for failed Clerk requests
3. Elements tab - is there a `<SignIn />` component in DOM?

**Possible causes**:
- Clerk key invalid or wrong format
- CORS blocking Clerk requests
- Ad blocker blocking Clerk
- Clerk Dashboard domain not allowed

### Issue 3: Wrong Route

**Symptom**: 404 or wrong page when clicking sign in

**Check routes**:
- `/sign-in` → Should show `CombinedSignIn` component
- `/signup` → Should show `SignUpChooserPage`
- `/signup/client` → Should show `SignUpClientPage`

**Fix route mismatches**:
- ClerkProvider uses: `signInUrl="/sign-in"` and `signUpUrl="/signup"`
- Routes should match exactly

### Issue 4: Clerk Script Not Loading

**Symptom**: Console shows "Failed to download latest ClerkJS"

**Fixes**:
1. Check internet connection
2. Check browser console for CORS/network errors
3. Verify Clerk Dashboard → Settings → Allowed Origins includes your domain
4. Try disabling ad blocker

## 🔧 Quick Fixes

### Fix 1: Restart Dev Server

```bash
# Stop dev server (Ctrl+C)
# Clear browser cache
# Restart
npm run dev
```

### Fix 2: Verify Environment Variable

Create/update `.env.local`:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_live_Y2xlcmsuc3RyYW5kbHlldS5jb20k
```

### Fix 3: Check Clerk Dashboard

1. Go to https://dashboard.clerk.com
2. Select your application
3. Settings → Allowed Origins
4. Add: `http://localhost:8083` (for dev)
5. Add: `https://app.strandlyeu.com` (for production)

### Fix 4: Test Direct Navigation

Try navigating directly:
- `http://localhost:8083/sign-in`
- `http://localhost:8083/signup`
- `http://localhost:8083/signup/client`

## 🧪 Test Checklist

- [ ] Browser console has no errors
- [ ] `import.meta.env.VITE_CLERK_PUBLISHABLE_KEY` is defined
- [ ] Clerk components exist in DOM (check Elements tab)
- [ ] Network requests to Clerk succeed
- [ ] No CORS errors in console
- [ ] Routes `/sign-in` and `/signup` work
- [ ] ClerkProvider wraps app correctly

## 📞 If Still Not Working

1. **Check which app file is running**:
   - Is it `App.tsx` or `SecureApp.tsx`?
   - Check `main.tsx` to see which is imported

2. **Check for route conflicts**:
   - Some routes use `/signin` (no dash)
   - Some use `/sign-in` (with dash)
   - ClerkProvider uses `/sign-in`

3. **Verify Clerk key format**:
   - Should start with `pk_live_` (production) or `pk_test_` (dev)
   - No extra spaces or quotes

4. **Check for multiple ClerkProvider instances**:
   - Should only be ONE ClerkProvider wrapping the app

---

**Need more help?** Share:
1. Browser console errors
2. Network tab errors (Clerk requests)
3. What you see when visiting `/sign-in`
4. Screenshot of the page



