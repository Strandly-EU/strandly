# 🔐 Directus Permissions Fix - Complete Guide

## 🚨 **Current Issue: 403 FORBIDDEN**

The Directus token is valid but lacks **write permissions** for the collections.

### **Evidence:**
- ✅ API accessible (200 status)
- ✅ Can read collections (0 records found)
- ❌ Cannot create users (403 FORBIDDEN)
- ❌ Cannot create profiles (403 FORBIDDEN)

## 🔧 **Complete Fix Required**

### **Step 1: Configure Token Permissions in Directus Admin**

1. **Access Directus Admin:**
   ```
   URL: https://strandly.onrender.com/admin
   Login: koechcreatives@gmail.com / p@55word
   ```

2. **Go to Settings → Access Tokens:**
   - Find your token: `hUbP4FDxmKGefw8cp_chFsu_nhBgFKwN`
   - Click "Edit" or "Configure"

3. **Set Permissions for Each Collection:**

   **For `user_profiles` collection:**
   - ✅ **Read**: Allow
   - ✅ **Create**: Allow  
   - ✅ **Update**: Allow
   - ✅ **Delete**: Allow (optional)

   **For `stylist_profiles` collection:**
   - ✅ **Read**: Allow
   - ✅ **Create**: Allow
   - ✅ **Update**: Allow
   - ✅ **Delete**: Allow (optional)

   **For `client_profiles` collection:**
   - ✅ **Read**: Allow
   - ✅ **Create**: Allow
   - ✅ **Update**: Allow
   - ✅ **Delete**: Allow (optional)

### **Step 2: Alternative - Create New Token with Full Permissions**

If you can't edit the existing token:

1. **Create New Token:**
   - Go to Settings → Access Tokens
   - Click "Create Token"
   - Name: "Strandly App Full Access"
   - Expiration: "Never" or long duration
   - **Permissions**: Select "Full Access" or "Admin"

2. **Update Environment:**
   ```bash
   # Update your environment with new token
   export VITE_DIRECTUS_TOKEN="NEW_FULL_ACCESS_TOKEN"
   ```

### **Step 3: Test the Fix**

```bash
# Test with updated permissions
node test-directus-api.js
```

**Expected Results:**
- ✅ API accessible (200)
- ✅ Can read collections
- ✅ Can create users (201)
- ✅ Can create profiles (201)

## 🎯 **Why This Happened**

1. **Token Scope**: The token was created with read-only permissions
2. **Collection Access**: Token doesn't have write access to new collections
3. **Permission Inheritance**: Token permissions weren't updated when collections were created

## 🚀 **Quick Fix Options**

### **Option 1: Edit Existing Token (Recommended)**
1. Login to Directus admin
2. Go to Settings → Access Tokens
3. Edit your token permissions
4. Add write permissions for all collections

### **Option 2: Create New Admin Token**
1. Create new token with "Admin" role
2. Update environment variable
3. Test API access

### **Option 3: Use Admin Credentials (Temporary)**
If token editing fails, use admin login directly in the API:

```javascript
// Temporary solution in simple-directus-api.ts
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

## 📊 **Verification Steps**

### **1. Test API Permissions**
```bash
# Should return 201 (Created) instead of 403
node test-directus-api.js
```

### **2. Test Stylist Creation**
1. Go to `/onboarding/stylist/signup`
2. Complete signup process
3. Check Directus admin for new records

### **3. Verify Collections**
- `user_profiles` should show new users
- `stylist_profiles` should show new profiles
- `client_profiles` should show new profiles

## 🎯 **Expected Results After Fix**

### **API Responses:**
- ✅ `GET /items/user_profiles` → 200 (with data)
- ✅ `POST /items/user_profiles` → 201 (created)
- ✅ `POST /items/stylist_profiles` → 201 (created)

### **Application Behavior:**
- ✅ Stylist signup completes successfully
- ✅ Data saved to Directus
- ✅ New stylists appear on search page
- ✅ No more permission errors

## 🚨 **Critical Actions Required**

1. **IMMEDIATE**: Configure token permissions in Directus admin
2. **ALTERNATIVE**: Create new token with full permissions
3. **TEST**: Verify API access works
4. **UPDATE**: Environment variables if using new token
5. **VERIFY**: Stylist creation works end-to-end

---

**The issue is now permissions, not authentication. Once the token has write permissions, stylist creation will work perfectly!** 🚀
