# User Type-Based Redirection Implementation

## Overview

This document describes the implementation of user type-based redirection that ensures clients are directed to `EditClientProfile.tsx` and stylists are directed to `EditStylistProfile.tsx` after successful authentication.

## Implementation Details

### 1. SSO Callback Redirection (`src/pages/SSOCallback.tsx`)

**Purpose**: Handles post-authentication redirection based on user type stored in Clerk metadata.

**Key Features**:
- Detects user type from `user.publicMetadata.userType`
- Automatic redirection after 2-second delay
- Manual "Go to Profile" button for immediate navigation
- Fallback to home page for users without user type

**User Type Detection**:
```typescript
const userType = user.publicMetadata?.userType as string;

if (userType === 'stylist') {
  navigate('/edit-stylist-profile', { replace: true });
} else if (userType === 'client') {
  navigate('/edit-client-profile', { replace: true });
} else {
  navigate('/', { replace: true });
}
```

**Redirection Flow**:
1. User completes SSO authentication
2. Component checks `user.publicMetadata.userType`
3. Automatically redirects to appropriate profile page
4. Provides manual "Go to Profile" button as backup

### 2. NotFound Component Redirection (`src/pages/NotFound.tsx`)

**Purpose**: Provides intelligent 404 error handling with user type-aware profile navigation.

**Key Features**:
- Shows "Go to Profile" button only for signed-in users
- Redirects to appropriate profile based on user type
- Context-aware error messaging
- Multiple recovery options

**User Type Detection**:
```typescript
const handleGoToProfile = () => {
  if (isSignedIn && user?.publicMetadata?.userType === 'stylist') {
    navigate('/edit-stylist-profile', { replace: true });
  } else if (isSignedIn && user?.publicMetadata?.userType === 'client') {
    navigate('/edit-client-profile', { replace: true });
  } else {
    navigate('/', { replace: true });
  }
};
```

**UI Behavior**:
- "Go to Profile" button only appears for authenticated users
- Button text and icon provide clear indication of action
- Seamless navigation to appropriate profile page

## User Experience Flow

### For Stylists
1. **SSO Authentication**: After successful SSO, stylists are automatically redirected to `/edit-stylist-profile`
2. **404 Errors**: If stylists hit a 404, they see a "Go to Profile" button that takes them to their stylist profile
3. **Profile Access**: Direct access to stylist-specific features and settings

### For Clients
1. **SSO Authentication**: After successful SSO, clients are automatically redirected to `/edit-client-profile`
2. **404 Errors**: If clients hit a 404, they see a "Go to Profile" button that takes them to their client profile
3. **Profile Access**: Direct access to client-specific features and appointments

### For Users Without User Type
1. **SSO Authentication**: Redirected to home page (`/`)
2. **404 Errors**: No profile button shown, redirected to home
3. **Profile Access**: Must complete onboarding to set user type

## Technical Implementation

### User Type Detection
```typescript
// Get user type from Clerk metadata
const userType = user.publicMetadata?.userType as string;

// Check if user is signed in and has user type
if (isSignedIn && user?.publicMetadata?.userType) {
  // Redirect based on user type
}
```

### Route Configuration
```typescript
// Protected routes with user type validation
<Route 
  path="/edit-stylist-profile" 
  element={<ProtectedRoute userType="stylist"><EditStylistProfile /></ProtectedRoute>}
/>
<Route 
  path="/edit-client-profile" 
  element={<ProtectedRoute userType="client"><EditClientProfile /></ProtectedRoute>}
/>
```

### Error Handling
- Graceful fallback to home page for users without user type
- Clear error messages for authentication failures
- Multiple recovery options for different scenarios

## Testing

### Test Coverage
- **SSO Callback Tests**: Verify automatic redirection based on user type
- **NotFound Tests**: Verify profile button visibility and functionality
- **User Type Detection**: Test with different user types and edge cases
- **Error Scenarios**: Test fallback behavior for users without user type

### Test Scenarios
1. **Stylist SSO**: Should redirect to `/edit-stylist-profile`
2. **Client SSO**: Should redirect to `/edit-client-profile`
3. **No User Type**: Should redirect to home page
4. **404 for Stylist**: Should show profile button leading to stylist profile
5. **404 for Client**: Should show profile button leading to client profile
6. **404 for Non-Authenticated**: Should not show profile button

## Configuration Requirements

### Clerk Setup
- User metadata must include `userType` field
- Values: `'stylist'` or `'client'`
- Set during user onboarding process

### Route Protection
- `EditStylistProfile` requires `userType: 'stylist'`
- `EditClientProfile` requires `userType: 'client'`
- Fallback route for users without user type

## User Onboarding Integration

### Stylist Onboarding
1. User signs up as stylist
2. `userType: 'stylist'` is set in Clerk metadata
3. User is redirected to stylist profile after authentication

### Client Onboarding
1. User signs up as client
2. `userType: 'client'` is set in Clerk metadata
3. User is redirected to client profile after authentication

## Error Scenarios Handled

1. **Missing User Type**: Redirect to home page
2. **Invalid User Type**: Redirect to home page
3. **Authentication Failure**: Show error with retry options
4. **Network Issues**: Graceful error handling with recovery options

## Performance Considerations

- **Automatic Redirection**: 2-second delay allows for smooth UX
- **Manual Override**: Immediate navigation via button click
- **Error Recovery**: Multiple fallback options prevent user frustration

## Security Considerations

- **Route Protection**: User type validation at route level
- **Metadata Validation**: Verify user type before redirection
- **Fallback Security**: Safe defaults for edge cases

## Maintenance

### Regular Tasks
- Monitor user type assignment during onboarding
- Verify redirection behavior after updates
- Test error scenarios and recovery options
- Review user feedback for UX improvements

### Code Quality
- TypeScript type safety for user metadata
- Consistent error handling patterns
- Clear separation of concerns
- Comprehensive test coverage

## Future Enhancements

1. **Advanced User Types**: Support for additional user roles
2. **Custom Redirections**: User-configurable post-login destinations
3. **Analytics Integration**: Track redirection success rates
4. **A/B Testing**: Test different redirection strategies

## Conclusion

This implementation ensures that users are always directed to the appropriate profile page based on their user type, providing a seamless and intuitive user experience. The solution handles edge cases gracefully and provides multiple recovery options for different scenarios.
