# Fix for Directus user_profiles Collection Error

## Problem
The error `"parentItem[parentRelationField].push is not a function"` occurs in the Directus CMS when working with the `user_profiles` collection. This happens when Directus tries to treat JSONB fields as array relations instead of JSON fields.

## Root Cause
Directus is misinterpreting JSONB fields (`favorite_stylists`, `appointment_history`, `product_orders`, etc.) as relation fields and trying to use array methods like `.push()` on them.

## Solution

### 1. Database Level Fixes (✅ Completed)
- ✅ Set proper default values for all JSONB fields
- ✅ Added NOT NULL constraints to prevent NULL values
- ✅ Updated existing records with proper defaults

### 2. Directus Collection Configuration Fix (Manual Steps Required)

#### Step 1: Access Directus Admin
1. Go to your Directus admin panel
2. Navigate to **Settings** → **Data Model**
3. Find and select the `user_profiles` collection

#### Step 2: Fix Field Configurations
For each of these JSONB fields, update their configuration:

**Fields to fix:**
- `favorite_stylists`
- `appointment_history`
- `product_orders`
- `notification_preferences`
- `privacy_settings`
- `metadata`

**For each field:**
1. Click on the field name
2. In the field configuration:
   - **Interface**: Set to "Code" or "JSON"
   - **Special**: Leave EMPTY (this is crucial!)
   - **Display**: Set to "Raw" or "JSON"
   - **Options**: 
     - Language: `json`
     - Line Numbers: `true`
3. Save the field configuration

#### Step 3: Remove Any Relation Configurations
1. Check if any of these fields have relation configurations
2. If they do, remove them completely
3. Ensure the "Special" field is empty for all JSONB fields

#### Step 4: Collection Settings
1. Go to the collection settings (gear icon)
2. Ensure the collection is properly configured:
   - **Display Template**: `{{first_name}} {{last_name}}`
   - **Sort Field**: `created_at`
   - **Archive Field**: None

### 3. Verification Steps

#### Test the Collection
1. Try to create a new user in the `user_profiles` collection
2. Try to edit existing users
3. Check if the JSONB fields work properly

#### Expected Behavior
- JSONB fields should display as JSON editors
- No more "push is not a function" errors
- Fields should accept JSON arrays and objects properly

### 4. Alternative Quick Fix

If the above doesn't work, you can temporarily:

1. **Rename the collection** in Directus admin:
   - Go to Settings → Data Model
   - Rename `user_profiles` to `user_profiles_backup`
   - Create a new collection called `user_profiles`
   - Reconfigure all fields properly

2. **Or delete and recreate** the collection:
   - Export the data first
   - Delete the collection
   - Recreate it with proper field configurations
   - Import the data back

### 5. Prevention

To prevent this issue in the future:
- Always configure JSONB fields as JSON, not relations
- Use proper field interfaces for JSON data
- Avoid using "Special" field configurations for JSONB fields
- Test collection configurations before deploying

## Status
- ✅ Database constraints applied
- ✅ Default values set
- ⏳ Manual Directus configuration required
- ⏳ Testing needed

## Next Steps
1. Follow the manual configuration steps above
2. Test the collection in Directus admin
3. Verify no more errors occur
4. Update any frontend code if needed

