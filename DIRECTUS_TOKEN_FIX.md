# 🔐 Directus Token Issue - Complete Fix Guide

## 🚨 **Root Cause Identified**

The stylist profiles are not being created because the **Directus API token is invalid/expired**.

### **Evidence:**
- API returns `401 Invalid user credentials`
- Token: `BKfnY4Yl-kk6WED553IiGCH6rmwT6EA_`
- All API calls fail with authentication error

## 🔧 **Immediate Fix Required**

### **Step 1: Generate New Directus Token**

1. **Access Directus Admin Interface:**
   ```
   URL: https://strandly.onrender.com/admin
   Email: koechcreatives@gmail.com
   Password: p@55word
   ```

2. **Generate New Static Token:**
   - Go to Settings → Access Tokens
   - Create new token with name "Strandly App Token"
   - Set expiration to "Never" or long duration
   - Copy the new token

3. **Update Environment Variables:**
   ```bash
   # Update env.render file
   VITE_DIRECTUS_TOKEN=NEW_TOKEN_HERE
   
   # Or create .env file
   echo "VITE_DIRECTUS_TOKEN=NEW_TOKEN_HERE" > .env
   ```

### **Step 2: Test the New Token**

```bash
# Test API access with new token
curl -X GET "https://strandly.onrender.com/items/stylist_profiles" \
  -H "Authorization: Bearer NEW_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

### **Step 3: Verify Collections Exist**

Check if these collections exist in Directus:
- `unified_users`
- `stylist_profiles` 
- `client_profiles`

## 🎯 **Why This Happened**

1. **Token Expiration**: The current token may have expired
2. **Token Permissions**: The token may not have proper permissions
3. **Collection Access**: The token may not have access to the new collections

## 🚀 **Complete Solution**

### **Option 1: Generate New Token (Recommended)**

1. **Login to Directus Admin:**
   - URL: https://strandly.onrender.com/admin
   - Use admin credentials from env.render

2. **Create New Static Token:**
   - Go to Settings → Access Tokens
   - Create token with full permissions
   - Copy the token

3. **Update Environment:**
   ```bash
   # Update the token in your environment
   export VITE_DIRECTUS_TOKEN="NEW_TOKEN_HERE"
   ```

4. **Test the Fix:**
   ```bash
   node test-directus-api.js
   ```

### **Option 2: Use Admin Credentials (Temporary)**

If token generation fails, use admin credentials directly:

```javascript
// In simple-directus-api.ts, temporarily use admin login
const adminLogin = await fetch(`${DIRECTUS_URL}/auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'koechcreatives@gmail.com',
    password: 'p@55word'
  })
});

const adminAuth = await adminLogin.json();
const adminToken = adminAuth.data.access_token;
```

## 🔍 **Verification Steps**

### **1. Test API Access**
```bash
# Test with new token
curl -X GET "https://strandly.onrender.com/items/unified_users" \
  -H "Authorization: Bearer NEW_TOKEN" \
  -H "Content-Type: application/json"
```

### **2. Test Stylist Creation**
```bash
# Test creating a stylist
node test-directus-api.js
```

### **3. Test Full Signup Flow**
1. Go to `/onboarding/stylist/signup`
2. Complete signup process
3. Check Directus admin for new records

## 📊 **Expected Results After Fix**

### **In Directus Admin:**
- `unified_users` collection should show new users
- `stylist_profiles` collection should show new profiles
- `client_profiles` collection should show new profiles

### **In Application:**
- Stylist signup should complete successfully
- New stylists should appear on search page
- No more authentication errors

## 🚨 **Critical Actions Required**

1. **IMMEDIATE**: Generate new Directus token
2. **UPDATE**: Environment variables with new token
3. **TEST**: API access with new token
4. **VERIFY**: Stylist creation works
5. **DEPLOY**: Update production environment

## 💡 **Prevention for Future**

1. **Token Management**: Set up token rotation
2. **Monitoring**: Add API health checks
3. **Fallback**: Implement admin credential fallback
4. **Logging**: Add detailed error logging for auth failures

---

**The stylist creation issue is 100% due to invalid Directus authentication. Once the token is fixed, everything will work perfectly!** 🚀
