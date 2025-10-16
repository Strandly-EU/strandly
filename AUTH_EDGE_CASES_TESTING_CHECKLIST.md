# 🧪 Authentication Edge Cases Testing Checklist

## Status: In Progress
**Last Updated:** October 15, 2025
**Testing Environment:** Strandly Application (localhost:8083 + Render deployment)

---

## 🚨 HIGH PRIORITY EDGE CASES

### 1. User Type Switching & Metadata Conflicts ⚠️
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Client → Stylist Dashboard Access**
  - Steps: 
    1. Sign up as client
    2. Complete client onboarding
    3. Navigate to `/stylist/dashboard`
  - Expected: "Switch to Stylist Mode" message with option to become stylist
  - Actual: _To be tested_

- [ ] **Stylist → Client Dashboard Access**
  - Steps:
    1. Sign up as stylist
    2. Complete stylist onboarding
    3. Navigate to `/discovery` or `/client/dashboard`
  - Expected: Access granted or appropriate redirect
  - Actual: _To be tested_

- [ ] **User Type Switching Mid-Session**
  - Steps:
    1. Login as client
    2. Update Clerk metadata to 'stylist'
    3. Refresh page
  - Expected: User type updates, appropriate redirect
  - Actual: _To be tested_

- [ ] **Metadata Desync (Clerk vs Directus)**
  - Steps:
    1. User has `userType: 'client'` in Clerk
    2. User has `user_type: 'stylist'` in Directus
    3. Login and check which takes precedence
  - Expected: Directus should be source of truth (per `useUserTypeDetection`)
  - Actual: _To be tested_

#### Known Issues:
- `useUserTypeDetection` hook checks Directus first, then Clerk metadata
- Potential race condition if both systems update simultaneously

---

### 2. Network Failures & API Errors 🌐
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Directus API Returns 500 Error**
  - Steps:
    1. Simulate Directus downtime
    2. Attempt signup/login
  - Expected: Fallback to localStorage, show user-friendly error
  - Actual: _To be tested_

- [ ] **Directus API Returns 403 Forbidden**
  - Steps:
    1. Use limited permission token
    2. Attempt to create user profile
  - Expected: Fallback mechanisms activate (robustDirectusApi)
  - Actual: _To be tested_
  - **Note:** Fallback storage implemented in `robustDirectusApi`

- [ ] **Network Timeout During Authentication**
  - Steps:
    1. Throttle network to 3G
    2. Attempt signup
  - Expected: Loading state, timeout after 30s, retry option
  - Actual: _To be tested_

- [ ] **Complete API Unavailability**
  - Steps:
    1. Disable network
    2. Attempt to use app
  - Expected: Offline mode message, cached data usage
  - Actual: _To be tested_

- [ ] **Partial API Response (Malformed Data)**
  - Steps:
    1. Mock API to return incomplete JSON
    2. Attempt authentication
  - Expected: Error handling, retry mechanism
  - Actual: _To be tested_

#### Known Implementations:
- `robustDirectusApi` has fallback to localStorage
- Retry mechanisms in `api-retry.ts`
- Rate limiting in `rate-limiter.ts`

---

### 3. Session Expiry & Token Refresh 🔐
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Clerk Session Expires While Using App**
  - Steps:
    1. Login
    2. Wait for session to expire (or manually expire)
    3. Attempt to navigate
  - Expected: Redirect to login with "Session expired" message
  - Actual: _To be tested_

- [ ] **Directus Token Expires During Operation**
  - Steps:
    1. Login
    2. Manually expire Directus token
    3. Attempt profile update
  - Expected: Token refresh, operation continues
  - Actual: _To be tested_

- [ ] **Token Refresh Fails**
  - Steps:
    1. Login
    2. Invalidate refresh token
    3. Attempt operation
  - Expected: Force logout, redirect to login
  - Actual: _To be tested_

- [ ] **Session Persists After Logout**
  - Steps:
    1. Login
    2. Logout
    3. Check localStorage/cookies
  - Expected: All auth data cleared
  - Actual: _To be tested_

---

## 🔧 MEDIUM PRIORITY EDGE CASES

### 4. Incomplete Onboarding Recovery 📝
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Client Onboarding Interrupted**
  - Steps:
    1. Start client signup
    2. Complete step 1 only
    3. Close browser
    4. Return to app
  - Expected: Resume from step 2 or prompt to complete
  - Actual: _To be tested_

- [ ] **Stylist Onboarding Interrupted**
  - Steps:
    1. Start stylist signup
    2. Complete personal info only
    3. Close browser
    4. Return to app
  - Expected: Resume from bio page
  - Actual: _To be tested_

- [ ] **Onboarding Data Corruption**
  - Steps:
    1. Start onboarding
    2. Manually corrupt localStorage data
    3. Attempt to continue
  - Expected: Reset onboarding, start fresh
  - Actual: _To be tested_

#### Known Implementations:
- `OnboardingRedirect` component checks completion status
- `allowIncompleteOnboarding` flag exists for stylists

---

### 5. Concurrent Sessions & Device Management 💻📱
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Login on Multiple Devices Simultaneously**
  - Steps:
    1. Login on desktop
    2. Login on mobile (same account)
    3. Update profile on desktop
    4. Check mobile
  - Expected: Data syncs across devices
  - Actual: _To be tested_

- [ ] **Logout on One Device**
  - Steps:
    1. Login on 2 devices
    2. Logout on device 1
    3. Check device 2
  - Expected: Device 2 remains logged in
  - Actual: _To be tested_

- [ ] **Session Conflict Between Devices**
  - Steps:
    1. Login on device 1
    2. Login on device 2
    3. Update metadata on device 1
    4. Refresh device 2
  - Expected: Device 2 sees updated metadata
  - Actual: _To be tested_

---

### 6. Race Conditions & Timing Issues ⚡
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Rapid Clicking During Signup**
  - Steps:
    1. Go to signup page
    2. Click "Sign Up" button 10 times rapidly
  - Expected: Single signup request, prevent duplicates
  - Actual: _To be tested_

- [ ] **Multiple Auth Operations Simultaneously**
  - Steps:
    1. Trigger signup and login simultaneously
    2. Check database for duplicates
  - Expected: One operation completes, other fails gracefully
  - Actual: _To be tested_

- [ ] **Component Unmounts During Auth**
  - Steps:
    1. Start authentication
    2. Navigate away immediately
    3. Check for memory leaks
  - Expected: Cleanup functions run, no errors
  - Actual: _To be tested_

#### Known Implementations:
- `useAuthStateLock` prevents rapid auth changes
- `useNavigationLock` prevents rapid navigation

---

## 🔍 LOW PRIORITY EDGE CASES

### 7. Browser Compatibility 🌐
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] Chrome (Desktop)
- [ ] Safari (Desktop)
- [ ] Firefox (Desktop)
- [ ] Edge (Desktop)
- [ ] Chrome (Mobile)
- [ ] Safari (iOS)
- [ ] Firefox (Mobile)

For each browser:
- Sign up as client
- Sign up as stylist
- Login
- Logout
- Check Clerk integration works
- Check OAuth providers work

---

### 8. Deep Link & Direct URL Access 🔗
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Direct Access to Protected Routes (Unauthenticated)**
  - URLs to test:
    - `/stylist/dashboard`
    - `/client/dashboard`
    - `/favorites`
    - `/client/edit-profile`
  - Expected: Redirect to login
  - Actual: _To be tested_

- [ ] **Direct Access to Protected Routes (Authenticated)**
  - Steps:
    1. Login as client
    2. Directly access `/stylist/dashboard`
  - Expected: "Switch to Stylist Mode" message
  - Actual: _To be tested_

- [ ] **Bookmark Access After Session Expiry**
  - Steps:
    1. Bookmark dashboard while logged in
    2. Logout
    3. Clear session
    4. Click bookmark
  - Expected: Redirect to login, then back to dashboard
  - Actual: _To be tested_

- [ ] **Back Button Navigation Issues**
  - Steps:
    1. Navigate through app
    2. Use browser back button extensively
  - Expected: Proper navigation, no auth loops
  - Actual: _To be tested_

---

### 9. Mobile & Responsive Issues 📱
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Touch Interactions on Mobile**
  - Touch targets ≥ 44px
  - Smooth scrolling
  - No double-tap zoom issues

- [ ] **Mobile Keyboard Handling**
  - Viewport adjusts for keyboard
  - Focus management works
  - Input fields stay visible

- [ ] **Mobile Form Validation**
  - Error messages visible
  - Validation works with autocomplete
  - Touch-friendly error correction

- [ ] **Mobile Loading States**
  - Loading spinners work
  - Skeleton screens display
  - No frozen states

---

### 10. Error Recovery & Retry ♻️
**Status:** Pending Manual Testing

#### Test Scenarios:
- [ ] **Retry Mechanisms Work Correctly**
  - Test auto-retry on network errors
  - Test manual retry on failures
  - Test exponential backoff

- [ ] **Error Messages are User-Friendly**
  - No technical jargon
  - Clear action items
  - Proper localization

- [ ] **Recovery Flows are Intuitive**
  - Users can recover from errors
  - Clear path back to success
  - No dead ends

---

## 📊 Testing Summary

### Completed: 0/50+ test cases
### In Progress: User Type Switching
### Blocked: Browser automation tools setup

---

## 🛠️ Testing Tools Available
- ✅ Directus MCP (connected)
- ⚠️ Puppeteer MCP (partial - JS execution issues)
- ❌ Playwright MCP (browser extension not connected)
- ❌ Browser MCP (extension not connected)
- ✅ Terminal access
- ✅ Code analysis tools

---

## 📝 Next Steps
1. Set up browser automation tools properly
2. Test high-priority edge cases manually
3. Document results in this file
4. Fix identified issues
5. Re-test after fixes
6. Move to medium priority cases

---

## 🐛 Known Issues Found
- None yet (testing not started)

---

## ✅ Fixes Implemented
- None yet (testing not started)

