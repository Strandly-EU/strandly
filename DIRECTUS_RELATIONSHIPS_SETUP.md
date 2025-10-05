# 🏗️ **Setting Up User Relationships in Directus CMS**

## **Current Issues to Fix**

Based on the database analysis, I found these issues:
1. **Duplicate user_id columns** in both `stylist_profiles` and `client_profiles`
2. **Missing proper foreign key relationships**
3. **Inconsistent field configurations**

## **Step-by-Step Directus CMS Configuration**

### **Step 1: Clean Up Existing Fields**

First, let's remove the duplicate `user_id` columns and fix the relationships:

```sql
-- Remove duplicate user_id column from client_profiles
ALTER TABLE client_profiles DROP COLUMN user_id;

-- Remove duplicate user_id column from stylist_profiles  
ALTER TABLE stylist_profiles DROP COLUMN user_id;
```

### **Step 2: Configure Directus Collections**

#### **A. unified_users Collection**

**Fields to configure:**
```yaml
Collection: unified_users
Fields:
  - id: UUID (Primary Key)
  - email: String (Required, Unique)
  - first_name: String
  - last_name: String
  - phone_number: String
  - user_type: Dropdown (Required)
    Options: [Client, Stylist, Admin]
  - status: Dropdown (Default: active)
    Options: [active, inactive, suspended]
  - avatar: File (M2A to directus_files)
  - bio: Text
  - location_address: Text
  - location_city: String
  - location_country: String
  - location_latitude: Decimal
  - location_longitude: Decimal
  - created_at: DateTime
  - updated_at: DateTime
  - last_login: DateTime
  - is_verified: Boolean
  - gender: Dropdown
  - profile_picture_url: String
  - language_preference: Dropdown (Default: en)
  - favorite_stylists: JSON
  - appointment_history: JSON
  - product_orders: JSON
  - notification_preferences: JSON
  - privacy_settings: JSON
  - metadata: JSON
```

#### **B. stylist_profiles Collection**

**Fields to configure:**
```yaml
Collection: stylist_profiles
Fields:
  - id: UUID (Primary Key)
  - unified_user_id: UUID (M2O to unified_users) ⭐ KEY RELATIONSHIP
  - business_name: String
  - stylist_name: String
  - business_address: Text
  - business_phone: String
  - business_email: String
  - stylist_profile_picture_url: String
  - cover_image_url: String
  - bio: Text
  - specialties: Array (String)
  - badges: Array (String)
  - ratings: Decimal (Default: 0.0)
  - total_reviews: Integer (Default: 0)
  - years_experience: Integer (Default: 0)
  - is_top_rated: Boolean (Default: false)
  - is_featured: Boolean (Default: false)
  - is_verified: Boolean (Default: false)
  - availability: JSON (Default: {})
  - social_instagram: String
  - social_facebook: String
  - social_website: String
  - social_twitter: String
  - social_linkedin: String
  - created_at: DateTime
  - updated_at: DateTime
```

#### **C. client_profiles Collection**

**Fields to configure:**
```yaml
Collection: client_profiles
Fields:
  - id: UUID (Primary Key)
  - unified_user_id: UUID (M2O to unified_users) ⭐ KEY RELATIONSHIP
  - preferences: JSON (Default: {})
  - booking_history: JSON (Default: [])
  - favorite_stylists: JSON (Default: [])
  - notification_settings: JSON (Default: {})
  - created_at: DateTime
  - updated_at: DateTime
```

### **Step 3: Configure Directus Relationships**

#### **A. Create M2O Relationships**

**1. stylist_profiles → unified_users**
```yaml
Relationship Type: Many-to-One (M2O)
Collection: stylist_profiles
Field: unified_user_id
Related Collection: unified_users
Related Field: id
Display Template: "{{first_name}} {{last_name}} ({{user_type}})"
```

**2. client_profiles → unified_users**
```yaml
Relationship Type: Many-to-One (M2O)
Collection: client_profiles  
Field: unified_user_id
Related Collection: unified_users
Related Field: id
Display Template: "{{first_name}} {{last_name}} ({{user_type}})"
```

#### **B. Create O2M Relationships (Optional)**

**1. unified_users → stylist_profiles**
```yaml
Relationship Type: One-to-Many (O2M)
Collection: unified_users
Field: stylist_profile
Related Collection: stylist_profiles
Related Field: unified_user_id
```

**2. unified_users → client_profiles**
```yaml
Relationship Type: One-to-Many (O2M)
Collection: unified_users
Field: client_profile
Related Collection: client_profiles
Related Field: unified_user_id
```

### **Step 4: Configure Directus Permissions**

#### **A. Public Role Permissions**

**unified_users:**
```yaml
Read: ✅ (for public profile viewing)
Create: ❌ (only via API)
Update: ❌ (only via API)
Delete: ❌ (only via API)
```

**stylist_profiles:**
```yaml
Read: ✅ (for search functionality)
Create: ❌ (only via API)
Update: ❌ (only via API)
Delete: ❌ (only via API)
```

**client_profiles:**
```yaml
Read: ❌ (private data)
Create: ❌ (only via API)
Update: ❌ (only via API)
Delete: ❌ (only via API)
```

#### **B. Authenticated User Permissions**

**unified_users:**
```yaml
Read: ✅ (own record only)
Update: ✅ (own record only)
```

**stylist_profiles:**
```yaml
Read: ✅ (own record only)
Update: ✅ (own record only)
```

**client_profiles:**
```yaml
Read: ✅ (own record only)
Update: ✅ (own record only)
```

### **Step 5: Configure Directus Display Options**

#### **A. Collection Display Settings**

**unified_users:**
```yaml
Display Template: "{{first_name}} {{last_name}} ({{user_type}})"
Sort Field: created_at
Sort Direction: desc
```

**stylist_profiles:**
```yaml
Display Template: "{{business_name}} - {{stylist_name}}"
Sort Field: created_at
Sort Direction: desc
```

**client_profiles:**
```yaml
Display Template: "Client Profile for {{unified_user_id.first_name}} {{unified_user_id.last_name}}"
Sort Field: created_at
Sort Direction: desc
```

### **Step 6: Configure Directus Layouts**

#### **A. unified_users Layout**
```yaml
Tabs:
  - Basic Info: [first_name, last_name, email, phone_number, user_type, status]
  - Profile: [avatar, bio, location_address, location_city, location_country]
  - Settings: [language_preference, notification_preferences, privacy_settings]
  - Metadata: [created_at, updated_at, last_login, is_verified]
```

#### **B. stylist_profiles Layout**
```yaml
Tabs:
  - Business Info: [business_name, stylist_name, business_address, business_phone, business_email]
  - Profile: [stylist_profile_picture_url, cover_image_url, bio, specialties, badges]
  - Ratings: [ratings, total_reviews, years_experience, is_top_rated, is_featured]
  - Social: [social_instagram, social_facebook, social_website, social_twitter, social_linkedin]
  - Availability: [availability]
```

#### **C. client_profiles Layout**
```yaml
Tabs:
  - Preferences: [preferences]
  - History: [booking_history, favorite_stylists]
  - Notifications: [notification_settings]
```

### **Step 7: Configure Directus Hooks (Optional)**

#### **A. Before Create Hook**
```javascript
// Ensure user_type consistency
if (collection === 'stylist_profiles' && !payload.unified_user_id) {
  throw new Error('stylist_profiles must have a unified_user_id');
}

if (collection === 'client_profiles' && !payload.unified_user_id) {
  throw new Error('client_profiles must have a unified_user_id');
}
```

#### **B. After Create Hook**
```javascript
// Update user_type in unified_users when profile is created
if (collection === 'stylist_profiles') {
  await directus.items('unified_users').updateOne(payload.unified_user_id, {
    user_type: 'stylist'
  });
}

if (collection === 'client_profiles') {
  await directus.items('unified_users').updateOne(payload.unified_user_id, {
    user_type: 'client'
  });
}
```

## **🎯 Expected Result**

After configuration, you should have:

1. **Clean 1:0..1 relationships** between unified_users and profile tables
2. **Proper foreign key constraints** in the database
3. **Intuitive Directus CMS interface** for managing users and profiles
4. **Consistent data integrity** with proper validation
5. **Role-based access control** for different user types

## **🔧 Testing the Setup**

1. **Create a unified user** with user_type = 'stylist'
2. **Create a stylist profile** linked to that user
3. **Verify the relationship** shows correctly in Directus
4. **Test that a user cannot have both** stylist and client profiles
5. **Verify permissions** work correctly for different roles

This setup will give you a clean, professional user management system in Directus CMS! 🚀
