# How to Fix the 401 Errors - Complete Cache Clear

## The Problem
Your browser is using cached JavaScript that's making authenticated requests to Directus. Even though we fixed the Directus permissions, the browser is still using the old code.

## Solution: Complete Cache Clear

### Method 1: Hard Refresh (Try This First)
1. **Mac**: Press `Cmd + Option + R` (or `Cmd + Shift + R`)
2. **Windows/Linux**: Press `Ctrl + Shift + R` (or `Ctrl + F5`)

### Method 2: Clear All Browser Data (If Hard Refresh Doesn't Work)
1. Open DevTools (Press `F12`)
2. Go to the **Application** tab (Chrome) or **Storage** tab (Firefox)
3. In the left sidebar, click **Clear storage** or **Clear Site Data**
4. Make sure these are checked:
   - ✅ Cookies and other site data
   - ✅ Cached images and files
   - ✅ Local storage
   - ✅ Session storage
5. Click **Clear site data**
6. Close and reopen the browser tab

### Method 3: Incognito/Private Window (Quick Test)
1. Open a new Incognito/Private window
2. Navigate to your app
3. This will bypass all caches

### Method 4: Disable Cache in DevTools (For Development)
1. Open DevTools (Press `F12`)
2. Go to the **Network** tab
3. Check the box **Disable cache**
4. Keep DevTools open and refresh the page

## Verify the Fix
After clearing the cache, you should see:
- ✅ No 401 errors in the console
- ✅ Stylists loading on the page
- ✅ API requests to `/items/stylists` returning data (not 401)

## What We Fixed
- Fixed Directus permissions (changed from `null` to `{}` for public access)
- Updated API calls to use `first_name` and `last_name` directly
- Fixed all components to use the new field structure
- Built a fresh production bundle with all the updates

## If Still Having Issues
If you're still seeing 401 errors after clearing the cache, please let me know and I'll investigate further.
