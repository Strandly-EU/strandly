# 🔍 Debug: Stylist Not Showing in Search

## ✅ What I Fixed

1. **Directus URL Issues** - Fixed feedback/contact services using `/api` instead of full URL
2. **Enhanced Debug Logging** - Added comprehensive logging to help diagnose the issue

## 🔍 How to Debug This Issue

### Step 1: Check Browser Console

After refreshing the search page, look for these debug messages in the browser console:

#### ✅ Good Output:
```
🔍 Stylist search filter: {"status":{"_eq":"published"}}
📊 Found 2 stylists in database
   Stylist 1: Your Name (ID: 123, Status: published)
   Stylist 2: Another Name (ID: 456, Status: published)
```

#### ❌ Problem Output:
```
📊 Found 0 stylists in database
📊 Total stylists in database (any status): 2
⚠️ Stylists exist but have non-published status:
   - Your Name (ID: 123, Status: draft, Created: 2025-01-29T12:00:00Z)
   - Another Name (ID: 456, Status: draft, Created: 2025-01-29T11:00:00Z)
💡 To fix: Go to Directus Admin → stylist_profiles → Edit stylist → Change status to "published"
```

### Step 2: Check Directus Admin

1. Go to: https://api.strandlyeu.com/admin
2. Navigate to **stylist_profiles** collection
3. Find your newly created stylist
4. **Check the `status` field**:
   - ✅ **Must be `published`** to show in search
   - ❌ `draft` = Won't show (needs to be changed)
   - ❌ `archived` = Won't show

### Step 3: Verify Stylist Creation

Check if the stylist profile was actually created:

**In Directus Admin**:
1. Go to `stylist_profiles` collection
2. Filter by `date_created` (today's date)
3. Or search by email/business name
4. Verify the stylist exists

**If stylist doesn't exist**:
- Check if signup/onboarding completed successfully
- Check browser console for errors during signup
- Verify webhook handler is running (if using webhooks)

### Step 4: Fix Draft Stylists

If your stylist has `status: 'draft'`:

**Option A: Edit in Directus (Quick Fix)**
1. Go to Directus Admin → `stylist_profiles`
2. Find your stylist
3. Click Edit
4. Change `status` to `published`
5. Save
6. Refresh search page

**Option B: Check Why It Was Created as Draft**

The stylist should be created with `status: 'published'` by:
- ✅ Signup service (`simple-signup-service.ts`) - Sets `status: 'published'`
- ✅ Webhook handler (`server/api/webhooks/clerk.ts`) - Now sets `status: 'published'`

If it was created as `draft`, check:
- Which creation method was used
- If there were any errors during creation
- Browser console logs during account creation

## 📊 Common Issues & Solutions

### Issue 1: Stylist Created with Wrong Status

**Cause**: Old code created stylists as `draft`

**Fix**: The webhook and signup services now create with `status: 'published'`, but existing stylists need to be manually updated.

### Issue 2: Stylist Profile Not Created

**Cause**: Signup failed or webhook didn't fire

**Check**:
- Browser console during signup
- Directus `user_profiles` collection (should exist even if stylist profile doesn't)
- Webhook server logs (if using webhooks)

### Issue 3: Search Filter Too Restrictive

**Current filter**: Only `status: 'published'`

**Solution**: This is correct - draft stylists shouldn't appear. Fix the status instead.

### Issue 4: Stylist Exists But Not Showing

**Possible causes**:
1. Status is `draft` or `archived` (check in Directus)
2. Query/location filters are excluding it
3. Cache issue (try hard refresh: Cmd+Shift+R)

## 🧪 Quick Test

Create a test to verify stylist creation:

1. **Create a new stylist account**
2. **Check browser console** for:
   ```
   ✅ User profile created
   ✅ Stylist profile created
   ```
3. **Check Directus** for the new stylist
4. **Verify status is `published`**
5. **Refresh search page** (hard refresh: Cmd+Shift+R)
6. **Check console** for debug logs

## 🔧 Immediate Fix

**If you have a stylist that's not showing RIGHT NOW**:

1. Go to: https://api.strandlyeu.com/admin
2. Navigate to: **stylist_profiles**
3. Find: Your stylist (search by name, email, or date created)
4. Edit: Change `status` from `draft` to `published`
5. Save
6. Refresh: Your search page (hard refresh: Cmd+Shift+R)

**The stylist should appear immediately after changing the status!**

---

**All fixes are committed. Restart your dev server to see the enhanced debug logs!**



