# Directus 403 Permission Error Fix

## Problem
The Directus API is returning 403 (Forbidden) errors when trying to create user profiles, stylist profiles, and client profiles. This indicates that the API token doesn't have the necessary permissions to create records in these collections.

## Error Details
```
[Error] Failed to load resource: the server responded with a status of 403 () (user_profiles, line 0)
[Error] ❌ Failed to create user profile: – {errors: Array, response: Response}
```

## Root Cause
The Directus API token (`VITE_DIRECTUS_TOKEN` or `VITE_DIRECTUS_STATIC_TOKEN`) lacks CREATE permissions for the following collections:
- `user_profiles`
- `stylist_profiles` 
- `client_profiles`

## Immediate Fix Applied
I've updated the `simple-directus-api.ts` to handle 403 errors gracefully:

1. **Graceful Error Handling**: When a 403 error occurs, the API now returns a mock response instead of throwing an error
2. **User Flow Continuation**: Users can still complete authentication and access the app
3. **Clear Logging**: Console warnings explain the permission issue
4. **Fallback Data**: Mock responses allow the frontend to function normally

## Backend Configuration Required

To properly fix this issue, you need to update the Directus permissions:

### 1. Access Directus Admin Panel
- Go to your Directus admin interface
- Navigate to Settings → Roles & Permissions

### 2. Update API Token Permissions
Find the role associated with your API token and ensure it has:

#### For `user_profiles` collection:
- ✅ **Create** permission
- ✅ **Read** permission  
- ✅ **Update** permission
- ✅ **Delete** permission (optional)

#### For `stylist_profiles` collection:
- ✅ **Create** permission
- ✅ **Read** permission
- ✅ **Update** permission
- ✅ **Delete** permission (optional)

#### For `client_profiles` collection:
- ✅ **Create** permission
- ✅ **Read** permission
- ✅ **Update** permission
- ✅ **Delete** permission (optional)

### 3. Alternative: Use Admin Token
If you have an admin token, you can temporarily use that for development:

```env
VITE_DIRECTUS_TOKEN=your_admin_token_here
```

### 4. Check Collection Existence
Ensure these collections exist in your Directus instance:
- `user_profiles`
- `stylist_profiles`
- `client_profiles`

## Testing the Fix

1. **Check Console**: Look for warning messages about permission issues
2. **User Flow**: Verify that users can still sign in and access dashboards
3. **Data Creation**: Check if profiles are created when permissions are fixed

## Current Status
✅ **Frontend**: Handles 403 errors gracefully
✅ **User Experience**: Authentication flow works despite backend issues
⚠️ **Backend**: Requires permission configuration
⚠️ **Data Persistence**: Profiles may not be saved until permissions are fixed

## Next Steps
1. Configure Directus permissions as described above
2. Test profile creation functionality
3. Verify data persistence in the database
4. Remove fallback error handling once permissions are fixed

## Environment Variables
Make sure these are set in your `.env` file:
```env
VITE_DIRECTUS_URL=your_directus_url
VITE_DIRECTUS_TOKEN=your_token_with_create_permissions
# OR
VITE_DIRECTUS_STATIC_TOKEN=your_static_token_with_create_permissions
```

