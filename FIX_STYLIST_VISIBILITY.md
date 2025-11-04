# ✅ Fixed: New Stylist Not Appearing in Search

## 🐛 Issue

Newly created stylists weren't appearing in search results because:
1. **Webhook creates stylist profiles with `status: 'draft'`**
2. **Search only shows stylists with `status: 'published'`**

## ✅ Fix Applied

### 1. Updated Webhook Handler

Changed webhook to create stylist profiles with `status: 'published'` instead of `'draft'`:

**File**: `strandly/server/api/webhooks/clerk.ts`

```typescript
// Before:
status: 'draft', // Start as draft - stylist needs to complete onboarding

// After:
status: 'published', // Published by default - matches search filter requirements
```

This matches the behavior of the signup service, which also creates stylists with `status: 'published'`.

### 2. Enhanced Debug Logging

Added debug logging to help diagnose future issues:

- Logs filter being used in search
- Logs all found stylists with their status
- Warns if stylists exist but have non-published status
- Shows total stylists in database (any status) when search returns empty

**File**: `strandly/src/lib/simple-directus-api.ts` - `searchStylists` function

## 🧪 Testing

### Check Existing Stylist Status

If you have an existing stylist that's not showing:

1. Go to Directus Admin: `https://api.strandlyeu.com/admin`
2. Navigate to `stylist_profiles` collection
3. Find your stylist
4. Check the `status` field:
   - ✅ `published` = Will show in search
   - ❌ `draft` = Won't show in search (needs to be changed to `published`)
   - ❌ `archived` = Won't show in search

### Fix Existing Draft Stylist

If your stylist has `status: 'draft'`:

1. Edit the stylist in Directus
2. Change `status` to `published`
3. Save
4. Refresh the search page

### Test New Stylist Creation

1. Create a new stylist account
2. Check browser console for debug logs:
   ```
   🔍 Stylist search filter: {"status":{"_eq":"published"}}
   📊 Found X stylists in database
   ```
3. The new stylist should appear immediately if created via:
   - ✅ Signup service (`status: 'published'`)
   - ✅ Webhook (`status: 'published'` - after this fix)

## 📋 Status Values

| Status | Visible in Search? | Description |
|--------|---------------------|-------------|
| `published` | ✅ Yes | Active, visible stylist |
| `draft` | ❌ No | Not ready/under review |
| `archived` | ❌ No | Deactivated stylist |

## 🔄 Next Steps

1. **Fix existing draft stylists** - Change their status to `published` in Directus
2. **Restart dev server** - The changes are in code, restart to see updated behavior
3. **Test new stylist creation** - Create a new account and verify it appears

---

**Status**: ✅ Fixed - New stylists will now be created with `published` status and appear in search immediately.



