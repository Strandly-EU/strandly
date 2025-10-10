<!-- 8b497cf0-4e3c-406d-8482-a5f4677857ea fbae5864-1b62-4812-90ff-6705400785ce -->
# Fix Stylist Navigation to Dashboard

## Overview

Implement reliable navigation that redirects stylists to `/dashboard` (StylistDashboard.tsx) only after successful data sync, with complete client/stylist separation.

## Changes Required

### 1. Update CompletePage.tsx Redirect Logic

**File**: `src/pages/onboarding/stylist/CompletePage.tsx`

- Change redirect from `window.location.href = '/dashboard'` to use React Router's `navigate('/dashboard', { replace: true })`
- Ensure user_type is set in Clerk metadata BEFORE redirect
- Add additional check to verify stylist data exists in Directus before redirecting
- Current issues:
  - Lines 114, 200: Using `window.location.href` which bypasses React Router state
  - Line 93-107: User type setting happens but might not complete before redirect

### 2. Enhance useUserNavigation Hook

**File**: `src/hooks/useUserNavigation.ts`

Current logic (lines 59-77):

```typescript
if (userType === 'stylist') {
  const isOnboarding = path.startsWith('/onboarding');
  const isDashboardArea = path.startsWith('/dashboard') || path.startsWith('/edit-stylist-profile');
  
  if (!isOnboarding && !isDashboardArea && (isAuth || path === '/' || path.startsWith('/edit-client-profile'))) {
    navigate('/dashboard', { replace: true });
  }
}
```

Changes needed:

- Add check for `/onboarding/stylist/complete` to allow it to finish
- Improve redirect logic to handle post-signup navigation
- Add redirect for stylist on root path `/` when authenticated
- Ensure `/search` and public routes remain accessible to stylists

### 3. Update UnifiedAuthContext User Type Detection

**File**: `src/contexts/UnifiedAuthContext.tsx`

Current logic (lines 103-124):

- User type comes from Clerk metadata OR Directus
- Need to ensure Clerk metadata is always the source of truth
- Add fallback to check localStorage for user_type during initial load

Changes:

- Line 103: Prioritize Clerk metadata over Directus
- Add check for `stylistDataSynced` localStorage flag
- Ensure user_type is properly propagated to all user objects

### 4. Add Route Protection to StylistDashboard

**File**: `src/pages/dashboard/StylistDashboard.tsx`

Currently at line 261-286:

- Shows "Profile Not Found" if no stylist data
- Redirects to `/onboarding/stylist/personal`

Changes needed:

- Add check for user_type to ensure only stylists can access
- Redirect non-stylists to home page
- Add loading state while verifying user type

### 5. Create Dedicated Stylist Route Guard

**New File**: `src/components/auth/StylistRoute.tsx`

Create a wrapper component similar to ProtectedRoute that:

- Checks if user is authenticated
- Verifies user_type === 'stylist'
- Redirects clients to `/`
- Shows loading state during verification
- Allows route to render only for stylists

### 6. Update App.tsx Route Configuration

**File**: `src/App.tsx`

Wrap `/dashboard` route with the new StylistRoute guard:

```typescript
<StylistRoute>
  <Route path="/dashboard" element={<StylistDashboard />} />
</StylistRoute>
```

### 7. Enhance Client/Stylist Separation

Add checks in key locations:

- Header.tsx: Show different navigation based on user_type
- Index.tsx: Redirect authenticated stylists to dashboard
- Search.tsx: Allow both user types but show different CTAs

### 8. Add Fallback Navigation in ClerkProvider

**File**: `src/providers/ClerkProvider.tsx`

Update Clerk configuration:

- Set `signUpFallbackRedirectUrl` to check user type and route accordingly
- Add middleware to intercept redirects and check user_type

## Implementation Order

1. Create StylistRoute guard component
2. Update UnifiedAuthContext user type detection
3. Fix CompletePage redirect logic (use navigate instead of window.location)
4. Enhance useUserNavigation hook with better stylist detection
5. Add route protection to StylistDashboard
6. Update App.tsx with StylistRoute wrapper
7. Test complete flow: signup → complete → dashboard
8. Test login flow: existing stylist → dashboard

## Success Criteria

- Stylist completes onboarding → redirected to `/dashboard`
- Stylist logs in → immediately redirected to `/dashboard`
- Client logs in → stays on `/` (Index.tsx)
- Stylist cannot access client-only routes
- Client cannot access `/dashboard`
- No navigation loops or race conditions
- User type persists across page refreshes

### To-dos

- [ ] Update SimpleService interface in simple-directus-api.ts to match actual Directus schema
- [ ] Update getServices, createService, updateService, deleteService methods with correct implementation
- [ ] Add linkServiceToStylist and unlinkServiceFromStylist methods for many-to-many relationship
- [ ] Create useServices custom hook for service management logic
- [ ] Build ServiceCard component for displaying individual services
- [ ] Build ServiceFormDialog component for creating/editing services
- [ ] Build main ServiceManagement component with list view and actions
- [ ] Integrate ServiceManagement into StylistDashboard services tab
- [ ] Add cover image upload functionality for services
- [ ] Test all CRUD operations for services work correctly