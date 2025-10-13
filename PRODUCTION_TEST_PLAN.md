# Production Test Plan - Stylist Signup Flow

## 🎯 **Test Objective**
Verify that the stylist signup flow works correctly on production after implementing the fixes for Turnstile, authentication, and user type detection issues.

## 🧪 **Test Environment**
- **URL**: https://strandly-app.onrender.com/
- **Browser**: Chrome (latest)
- **Test Data**: Use unique email addresses for each test

## 📋 **Test Cases**

### **Test Case 1: Complete Stylist Signup Flow**
**Objective**: Verify end-to-end stylist signup works without errors

**Steps**:
1. Navigate to `https://strandly-app.onrender.com/`
2. Click "Join Strandly" button
3. Click "Sign up as a Stylist"
4. Fill out personal information:
   - First Name: "Test"
   - Last Name: "Stylist"
   - Phone: "+1234567890"
5. Click "Next" to proceed to bio page
6. Fill out bio information:
   - Headline: "Professional Afro Hair Stylist"
   - Bio: "Professional description with experience"
7. Click "Next" to proceed to images page
8. Click "Upload & Continue" (without uploading images)
9. Fill out Clerk signup form:
   - First Name: "Test"
   - Last Name: "Stylist"
   - Email: "test.stylist.{timestamp}@example.com"
   - Password: "TestPassword123!"
   - Check "I agree to the Terms of Service and Privacy Policy"
10. Click "Continue" button

**Expected Results**:
- ✅ No Turnstile multiple rendering warnings
- ✅ Continue button remains enabled and clickable
- ✅ Signup completes successfully
- ✅ User is redirected to stylist dashboard
- ✅ User is recognized as stylist

### **Test Case 2: Dashboard Access Verification**
**Objective**: Verify user can access and use the stylist dashboard

**Steps**:
1. Complete Test Case 1
2. Verify dashboard loads correctly
3. Check that user profile shows correct information
4. Verify navigation works within dashboard
5. Test sign out functionality

**Expected Results**:
- ✅ Dashboard loads without redirect loops
- ✅ User profile displays correctly
- ✅ Navigation works properly
- ✅ Sign out works correctly

### **Test Case 3: User Type Persistence**
**Objective**: Verify user type is properly set and persisted

**Steps**:
1. Complete Test Case 1
2. Check browser console for user type detection logs
3. Verify localStorage contains correct data:
   - `user_type: "stylist"`
   - `stylistOnboardingData` with complete data
4. Refresh the page
5. Verify user remains recognized as stylist

**Expected Results**:
- ✅ Console shows successful user type detection
- ✅ localStorage contains correct data
- ✅ Page refresh maintains stylist status
- ✅ No redirect to sign-in pages

### **Test Case 4: Error Handling**
**Objective**: Verify graceful handling of API errors

**Steps**:
1. Complete Test Case 1
2. Check browser console for any 403 errors
3. Verify that 403 errors don't block authentication
4. Verify user can still access dashboard despite API errors

**Expected Results**:
- ✅ 403 errors are logged but don't block flow
- ✅ User authentication succeeds despite API errors
- ✅ Dashboard access works with fallback data

### **Test Case 5: Turnstile Issue Prevention**
**Objective**: Verify Turnstile multiple rendering is prevented

**Steps**:
1. Navigate to signup page
2. Open browser developer tools
3. Check console for Turnstile warnings
4. Complete signup process
5. Verify no multiple Turnstile widget warnings

**Expected Results**:
- ✅ No "Turnstile has already been rendered" warnings
- ✅ Turnstile widget renders only once
- ✅ Form validation works correctly

## 🔍 **Monitoring Points**

### **Console Logs to Watch For**:
- `✅ StylistAuthContext: Found stylist indicators, creating user without API call`
- `✅ User type detected from localStorage: stylist`
- `✅ Clerk signup successful`
- `✅ StylistDashboard: Found stylist indicators, allowing access`

### **Console Warnings to Monitor**:
- `⚠️ API call failed, but user has stylist indicators, proceeding anyway`
- `⚠️ Rate limit exceeded for user profile creation, skipping...`
- `🔒 Auth state is locked, allowing access to prevent infinite loop`

### **Errors to Verify Are Handled**:
- 403 errors for `/api/items/user_profiles`
- Turnstile multiple rendering warnings
- Navigation throttling messages

## 📊 **Success Criteria**

The test is considered successful if:

1. **Signup Completion**: 100% of signup attempts complete successfully
2. **Dashboard Access**: 100% of users can access the stylist dashboard
3. **No Critical Errors**: No blocking errors or infinite loops
4. **User Type Recognition**: 100% of users are properly recognized as stylists
5. **Performance**: Signup completes within 30 seconds

## 🚨 **Known Issues to Monitor**

1. **API Permission Errors**: 403 errors may still occur but should not block the flow
2. **Rate Limiting**: May see rate limiting warnings but should not block functionality
3. **Circuit Breaker**: May see circuit breaker activation but should allow access

## 📝 **Test Report Template**

For each test case, record:

- **Test Case**: [Name]
- **Status**: ✅ Pass / ❌ Fail
- **Issues Found**: [List any issues]
- **Console Logs**: [Relevant log entries]
- **Screenshots**: [If applicable]
- **Notes**: [Additional observations]

## 🔄 **Retest Schedule**

- **Immediate**: After each deployment
- **Daily**: During active development
- **Weekly**: For regression testing
- **Before Release**: Full test suite execution
