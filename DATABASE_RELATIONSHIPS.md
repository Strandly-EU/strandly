# 🏗️ **Unified User Database Relationships**

## **Core Architecture**

```
┌─────────────────────────────────────────────────────────────────┐
│                        unified_users                            │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ id (UUID, PRIMARY KEY)                                 │    │
│  │ email (VARCHAR, UNIQUE)                               │    │
│  │ first_name, last_name, phone_number                    │    │
│  │ user_type (ENUM: 'client' | 'stylist' | 'admin')      │    │
│  │ status (ENUM: 'active' | 'inactive' | 'suspended')     │    │
│  │ avatar, bio, location_* fields                        │    │
│  │ created_at, updated_at, last_login                     │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                                │
                                │ 1:1 (Optional)
                                │
                    ┌───────────┴───────────┐
                    │                       │
                    ▼                       ▼
    ┌─────────────────────────┐   ┌─────────────────────────┐
    │    stylist_profiles     │   │    client_profiles      │
    │  ┌─────────────────┐   │   │  ┌─────────────────┐   │
    │  │ id (UUID, PK)   │   │   │  │ id (UUID, PK)   │   │
    │  │ unified_user_id │◄──┼───┼──┤ unified_user_id │   │
    │  │ business_name   │   │   │  │ preferences     │   │
    │  │ stylist_name    │   │   │  │ booking_history │   │
    │  │ business_*      │   │   │  │ favorite_stylists│   │
    │  │ specialties[]   │   │   │  │ notification_*  │   │
    │  │ ratings, badges │   │   │  └─────────────────┘   │
    │  │ social_*        │   │   └─────────────────────────┘
    │  │ availability    │   │
    │  └─────────────────┘   │
    └─────────────────────────┘
```

## **Relationship Rules**

### **1. One-to-One Relationships**
- **unified_users → stylist_profiles**: 1:0..1 (Optional)
- **unified_users → client_profiles**: 1:0..1 (Optional)

### **2. Business Logic Constraints**
```sql
-- A user can be EITHER a stylist OR a client, but not both
CHECK (
  (user_type = 'stylist' AND stylist_profile_id IS NOT NULL AND client_profile_id IS NULL) OR
  (user_type = 'client' AND client_profile_id IS NOT NULL AND stylist_profile_id IS NULL) OR
  (user_type = 'admin' AND stylist_profile_id IS NULL AND client_profile_id IS NULL)
)
```

### **3. Foreign Key Relationships**
```sql
-- stylist_profiles.unified_user_id → unified_users.id
ALTER TABLE stylist_profiles 
ADD CONSTRAINT fk_stylist_unified_user 
FOREIGN KEY (unified_user_id) REFERENCES unified_users(id) ON DELETE CASCADE;

-- client_profiles.unified_user_id → unified_users.id  
ALTER TABLE client_profiles 
ADD CONSTRAINT fk_client_unified_user 
FOREIGN KEY (unified_user_id) REFERENCES unified_users(id) ON DELETE CASCADE;
```

## **Data Flow Patterns**

### **User Registration Flow**
```
1. Clerk Authentication → Create unified_users record
2. User Type Selection:
   - If 'stylist' → Create stylist_profiles record
   - If 'client' → Create client_profiles record
3. Profile completion → Update respective profile table
```

### **Data Query Patterns**
```sql
-- Get stylist with user data
SELECT uu.*, sp.* 
FROM unified_users uu
LEFT JOIN stylist_profiles sp ON sp.unified_user_id = uu.id 
WHERE uu.user_type = 'stylist';

-- Get client with user data  
SELECT uu.*, cp.*
FROM unified_users uu
LEFT JOIN client_profiles cp ON cp.unified_user_id = uu.id
WHERE uu.user_type = 'client';
```

## **Benefits of This Structure**

### **✅ Advantages**
1. **Single Source of Truth**: All user data in `unified_users`
2. **Role Separation**: Clean separation of business vs client data
3. **Flexibility**: Easy to add new user types (admin, moderator, etc.)
4. **Performance**: Optimized queries with proper indexing
5. **Data Integrity**: Foreign key constraints prevent orphaned records
6. **Scalability**: Easy to extend with new profile types

### **🔧 Implementation Considerations**
1. **Cascade Deletes**: Deleting unified_users removes related profiles
2. **Unique Constraints**: Ensure one profile per user type
3. **Indexing**: Index on `unified_user_id` and `user_type` for performance
4. **Validation**: Application-level validation for business rules
5. **Migration**: Gradual migration from old structure to new

## **Migration Strategy**

### **Phase 1: Create New Structure**
```sql
-- Create unified_users table
-- Create stylist_profiles table  
-- Create client_profiles table
-- Set up foreign key relationships
```

### **Phase 2: Data Migration**
```sql
-- Migrate existing users to unified_users
-- Migrate stylist data to stylist_profiles
-- Migrate client data to client_profiles
-- Update application code to use new structure
```

### **Phase 3: Cleanup**
```sql
-- Remove old tables (stylists, directus_users, profiles)
-- Update all application references
-- Test and validate new structure
```

## **API Integration Points**

### **Frontend Components**
- **Search Page**: Query `stylist_profiles` + `unified_users`
- **User Profile**: Query based on `user_type` + respective profile
- **Authentication**: Create/update `unified_users` via Clerk webhooks
- **Onboarding**: Create appropriate profile based on user type

### **Backend Services**
- **User Service**: CRUD operations on `unified_users`
- **Profile Service**: CRUD operations on role-specific profiles
- **Search Service**: Join queries across tables
- **Analytics Service**: Aggregate data across user types
