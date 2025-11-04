# 📊 Comprehensive Logging Guide

## ✅ What's Been Added

I've added detailed logging throughout the entire stylist creation and search flow to help you diagnose issues.

## 🔍 Where to Find Logs

### Browser Console (Frontend)

When you create a stylist account or search for stylists, you'll see detailed logs in the browser console:

#### During Signup/Onboarding:
```
📝 Step 2: Creating stylist profile...
   Onboarding data business_name: Your Business
   Onboarding data first_name: John
   Onboarding data last_name: Doe
📝 Creating stylist profile with status: published
🔄 Creating stylist profile: { clerk_user_id: "...", status: "published", ... }
✅ Stylist profile created via SDK: { id: "123", status: "published", ... }
✅ Stylist profile created successfully: { id: "123", business_name: "...", status: "published" }
✅ Stylist created with correct status: published
🔍 Verified created stylist: { id: "123", name: "...", status: "published", ... }
```

#### During Search:
```
🔄 Starting stylist search...
   Search query: (empty)
   Location filter: (none)
   Services filter: (none)
   Price range: (none)
   Timestamp: 2025-01-29T12:00:00.000Z
🔍 Searching stylists with filters: {}
🔍 Stylist search filter: {"status":{"_eq":"published"}}
🔍 Directus URL: https://api.strandlyeu.com
🔍 Directus Token present: true
🔍 Query limit: 50
🔍 Full Directus query: { filter: {...}, limit: 50, fields: [...] }
✅ Directus query successful
📊 Found 2 stylists in database
   Stylist 1: Business Name (ID: 123, Status: published)
   Stylist 2: Another Name (ID: 456, Status: published)
✅ Search completed in 234ms
✅ Found 2 stylist(s) in results
✅ Successfully loaded 2 stylist(s) to display
```

### Server Console (Webhook Handler)

If using webhooks, check the webhook server logs:

```
🔄 Creating stylist profile via webhook: {
  clerk_user_id: "user_123",
  business_name: "Your Business",
  status: "published",
  user_id: "directus_123"
}
✅ Stylist profile created via webhook: {
  id: "stylist_123",
  business_name: "Your Business",
  status: "published",
  clerk_user_id: "user_123"
}
✅ Webhook created stylist with correct status: published
```

## 🚨 Error Logs to Watch For

### ❌ Wrong Status Error
```
❌ ERROR: Stylist created with wrong status!
   expected: "published"
   actual: "draft"
   id: "stylist_123"
```

**Fix**: The stylist was created with the wrong status. Check why the status field wasn't respected.

### ❌ Not Found in Search
```
⚠️ No stylists found! Check browser console for detailed status information.
⚠️ Stylists exist but have non-published status:
   - Business Name (ID: 123, Status: draft, Created: 2025-01-29T12:00:00Z)
💡 To fix: Go to Directus Admin → stylist_profiles → Edit stylist → Change status to "published"
```

**Fix**: Stylists exist but have `status: 'draft'`. Change to `published` in Directus.

### ❌ Directus Query Failed
```
❌ Directus query failed: {
  error: "Permission denied",
  response: { ... }
}
```

**Fix**: Check Directus token permissions or API configuration.

### ❌ Creation Failed
```
❌ Stylist profile creation returned null/undefined
❌ Failed to create stylist profile: { error: "..." }
```

**Fix**: Check Directus permissions, API token, or network issues.

## 📋 Debugging Checklist

When a stylist isn't showing:

1. **Check Browser Console** during signup:
   - ✅ Look for "✅ Stylist profile created successfully"
   - ✅ Verify status is "published"
   - ❌ If status is wrong, you'll see an error

2. **Check Browser Console** during search:
   - ✅ Look for search filter (should include `status: 'published'`)
   - ✅ Check how many stylists were found
   - ✅ Check if any stylists exist with non-published status

3. **Check Directus Admin**:
   - Go to: https://api.strandlyeu.com/admin
   - Navigate to: `stylist_profiles` collection
   - Find your stylist
   - Verify: `status` field is `published`

4. **Check Webhook Logs** (if using webhooks):
   - Look for creation success message
   - Verify status in webhook response
   - Check for any errors

## 🎯 Key Log Messages

### Success Indicators:
- `✅ Stylist profile created successfully`
- `✅ Stylist created with correct status: published`
- `✅ Search completed in Xms`
- `✅ Found X stylist(s) in results`

### Warning Indicators:
- `⚠️ No stylists found!`
- `⚠️ Stylists exist but have non-published status`

### Error Indicators:
- `❌ ERROR: Stylist created with wrong status!`
- `❌ Stylist profile creation returned null/undefined`
- `❌ Directus query failed`

## 🔧 Next Steps

1. **Restart your dev server** to load the new logging
2. **Create a new stylist account** and watch the browser console
3. **Search for stylists** and check the detailed logs
4. **Report back** with the specific log messages you see

The logs will tell us exactly what's happening at each step!



