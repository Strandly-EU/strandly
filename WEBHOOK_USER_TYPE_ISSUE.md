# 🔍 Webhook User Type Detection Issue

## 📋 Problem Identified

Looking at your webhook payload, I found the issue:

```json
{
  "public_metadata": {},  // Empty!
  "unsafe_metadata": {},  // Empty!
  "private_metadata": null
}
```

**The webhook defaults to `userType: 'client'` when metadata is empty**, so it only creates a **client profile**, not a **stylist profile**.

## 🎯 Why This Happens

1. **Clerk signup** creates the user first (triggers webhook)
2. **Webhook** checks `public_metadata.userType` → empty → defaults to `'client'`
3. **Webhook** creates **client profile only**
4. **Stylist profile** should be created during **onboarding flow**, but if onboarding is skipped/fails, no stylist profile exists

## ✅ Current Behavior

### Webhook Flow:
1. User created in Clerk → `user.created` event
2. Webhook creates `user_profile` in Directus with `user_type: 'client'`
3. Webhook creates **client_profile** (not stylist_profile)
4. Stylist profile is created later during **onboarding completion**

### Onboarding Flow (via signup service):
- `SimpleSignupService.createStylistUser()` creates the stylist profile
- This happens **after** Clerk signup, during the onboarding process

## 🔧 Solutions

### Option 1: Set User Type in Clerk (Recommended)

When users sign up as stylists, set the `userType` in Clerk metadata:

**In your signup component**, after user creation:
```typescript
await clerkClient.users.updateUser(user.id, {
  publicMetadata: { userType: 'stylist' }
});
```

This will make the webhook create a stylist profile immediately.

### Option 2: Always Create Stylist Profile (Current)

The current implementation:
- Webhook creates client profile (default)
- Onboarding flow creates stylist profile
- ✅ Works if onboarding completes
- ❌ Fails if onboarding is skipped

### Option 3: Detect from Signup URL/Path

Add logic to detect if user signed up from stylist signup page:

```typescript
// In webhook handler
const userType = clerkUser.public_metadata?.userType || 
                 (evt.event_attributes?.http_request?.path?.includes('/stylist') ? 'stylist' : 'client');
```

## 🧪 Testing

To test if the webhook processes your payload correctly:

1. **Start webhook server**: `cd strandly/server && npm run dev`
2. **Send test payload**: Use the Clerk webhook UI or curl
3. **Check logs**: You'll now see detailed logging about user type detection

### Expected Log Output:
```
🔍 User type detection: {
  clerkUserId: "user_2g7np7Hrk0SN6kj5EDMLDaKNL0S",
  public_metadata: {},
  detected_userType: "client",
  note: "⚠️ Will create client profile only. Stylist profile will be created during onboarding."
}
👤 Creating client profile (default userType=client)...
💡 Note: If this user signed up as a stylist, the stylist profile will be created during onboarding.
```

## 📊 Enhanced Logging Added

I've added comprehensive logging that will show:
- ✅ Exact user type detection logic
- ✅ Metadata values being checked
- ✅ Which profile type is being created
- ✅ Warnings if email is missing
- ✅ Detailed creation logs

## 🎯 Next Steps

1. **Restart webhook server** to see the new logs
2. **Create a test user** and check the logs
3. **For production**: Set `public_metadata.userType = 'stylist'` when users sign up as stylists

---

**The enhanced logging is committed. The webhook will now show exactly why it's creating a client vs stylist profile!**



