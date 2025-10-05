# 🎯 **DIRECTUS ROLES & PERMISSIONS STRUCTURE**

## **📱 STYLIST APP ACCESS ANALYSIS**

### **✅ YES - Stylists Should Have App Access**

**Reasons:**
1. **Profile Management** - Update their business information, services, portfolio
2. **Booking Management** - View and manage their appointments
3. **Client Communication** - Respond to messages and reviews
4. **Analytics Dashboard** - View their performance metrics
5. **Service Management** - Add/edit services and pricing
6. **Availability Management** - Set working hours and availability

**App Access Level:** **Limited App Access (Not Admin)**

---

## **🏗️ COMPLETE ROLES & PERMISSIONS STRUCTURE**

### **1. ADMINISTRATOR ROLE**
```sql
-- Role: Administrator
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('admin-role-id', 'Administrator', 'verified', 'Full system access and management', NULL);
```

**Permissions:**
- ✅ **All Collections**: Full CRUD access
- ✅ **User Management**: Create, read, update, delete all users
- ✅ **System Settings**: Access to all system configurations
- ✅ **Analytics**: Full access to all analytics and reports
- ✅ **Content Management**: Manage all content and media
- ✅ **Role Management**: Create and manage user roles
- ✅ **API Access**: Full API access with all permissions

**Use Cases:**
- System administrators
- Platform managers
- Content managers

---

### **2. STYLIST ROLE**
```sql
-- Role: Stylist
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('stylist-role-id', 'Stylist', 'scissors', 'Professional hair stylists with business management access', NULL);
```

**Permissions:**

#### **Own Data Management:**
- ✅ **unified_users**: Read/Update own profile
- ✅ **stylist_profiles**: Full CRUD on own profile
- ✅ **stylist_services**: Full CRUD on own services
- ✅ **stylist_portfolio**: Full CRUD on own portfolio
- ✅ **stylist_availability**: Full CRUD on own availability

#### **Business Operations:**
- ✅ **appointments**: Read/Update own appointments
- ✅ **appointment_services**: Read/Update own appointment services
- ✅ **appointment_reviews**: Read own reviews
- ✅ **clients**: Read client profiles (for appointments)

#### **Limited Access:**
- ❌ **Other stylists' data**: No access
- ❌ **Admin functions**: No access
- ❌ **User management**: No access
- ❌ **System settings**: No access

**Use Cases:**
- Professional hair stylists
- Salon owners
- Independent stylists

---

### **3. CLIENT ROLE**
```sql
-- Role: Client
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('client-role-id', 'Client', 'user', 'Hair service clients with booking and review access', NULL);
```

**Permissions:**

#### **Own Data Management:**
- ✅ **unified_users**: Read/Update own profile
- ✅ **client_profiles**: Full CRUD on own profile
- ✅ **appointments**: Read own appointments
- ✅ **appointment_services**: Read own appointment services

#### **Booking & Reviews:**
- ✅ **stylists**: Read stylist profiles and services
- ✅ **stylist_portfolio**: Read stylist portfolios
- ✅ **stylist_availability**: Read stylist availability
- ✅ **appointment_reviews**: Create/Read own reviews

#### **Limited Access:**
- ❌ **Stylist management**: No access
- ❌ **Admin functions**: No access
- ❌ **Other clients' data**: No access

**Use Cases:**
- Hair service clients
- Booking customers
- Review writers

---

### **4. MODERATOR ROLE**
```sql
-- Role: Moderator
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('moderator-role-id', 'Moderator', 'shield', 'Content moderation and user support access', NULL);
```

**Permissions:**

#### **Content Moderation:**
- ✅ **appointment_reviews**: Read/Update/Delete all reviews
- ✅ **stylist_profiles**: Read/Update stylist profiles
- ✅ **stylist_portfolio**: Read/Update/Delete portfolio items
- ✅ **appointments**: Read all appointments

#### **User Support:**
- ✅ **unified_users**: Read user profiles
- ✅ **clients**: Read client profiles
- ✅ **stylists**: Read stylist profiles

#### **Limited Access:**
- ❌ **System settings**: No access
- ❌ **User creation**: No access
- ❌ **Role management**: No access

**Use Cases:**
- Content moderators
- Customer support
- Quality assurance

---

### **5. PUBLIC ROLE**
```sql
-- Role: Public
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('public-role-id', 'Public', 'public', 'Public access for unauthenticated users', NULL);
```

**Permissions:**

#### **Read-Only Access:**
- ✅ **stylists**: Read stylist profiles (public info only)
- ✅ **stylist_services**: Read stylist services
- ✅ **stylist_portfolio**: Read stylist portfolios
- ✅ **appointment_reviews**: Read public reviews

#### **No Access:**
- ❌ **User data**: No access
- ❌ **Appointments**: No access
- ❌ **Private information**: No access

**Use Cases:**
- Unauthenticated users
- Public website visitors
- Search engine crawlers

---

## **🔐 DETAILED PERMISSIONS MATRIX**

### **Collection-Level Permissions**

| Collection | Admin | Stylist | Client | Moderator | Public |
|------------|-------|---------|--------|-----------|--------|
| **unified_users** | CRUD | R/U (own) | R/U (own) | R | R (limited) |
| **stylist_profiles** | CRUD | CRUD (own) | R | R/U | R (limited) |
| **client_profiles** | CRUD | R (appointments) | CRUD (own) | R | - |
| **stylist_services** | CRUD | CRUD (own) | R | R | R |
| **stylist_portfolio** | CRUD | CRUD (own) | R | R/U | R |
| **stylist_availability** | CRUD | CRUD (own) | R | R | R |
| **appointments** | CRUD | R/U (own) | R/U (own) | R | - |
| **appointment_services** | CRUD | R/U (own) | R/U (own) | R | - |
| **appointment_reviews** | CRUD | R (own) | CRUD (own) | CRUD | R |

### **Field-Level Permissions**

#### **Stylist Role Field Access:**
```json
{
  "unified_users": {
    "fields": ["id", "email", "first_name", "last_name", "phone_number", "avatar", "bio", "location_*"],
    "restrictions": ["password", "admin_notes", "internal_flags"]
  },
  "stylist_profiles": {
    "fields": "*", // All fields for own profile
    "restrictions": ["admin_notes", "internal_ratings"]
  }
}
```

#### **Client Role Field Access:**
```json
{
  "unified_users": {
    "fields": ["id", "email", "first_name", "last_name", "phone_number", "avatar"],
    "restrictions": ["bio", "location_*", "admin_notes"]
  },
  "stylists": {
    "fields": ["id", "business_name", "business_address", "business_phone", "ratings", "bio", "specialties"],
    "restrictions": ["internal_notes", "admin_flags"]
  }
}
```

---

## **🛠️ IMPLEMENTATION SCRIPTS**

### **1. Create Roles**
```sql
-- Create all roles
INSERT INTO directus_roles (id, name, icon, description, parent) VALUES
('admin-role-id', 'Administrator', 'verified', 'Full system access and management', NULL),
('stylist-role-id', 'Stylist', 'scissors', 'Professional hair stylists with business management access', NULL),
('client-role-id', 'Client', 'user', 'Hair service clients with booking and review access', NULL),
('moderator-role-id', 'Moderator', 'shield', 'Content moderation and user support access', NULL),
('public-role-id', 'Public', 'public', 'Public access for unauthenticated users', NULL);
```

### **2. Set Up Permissions**
```sql
-- Administrator permissions (all collections, all actions)
INSERT INTO directus_permissions (collection, action, permissions, validation, presets, fields) VALUES
('unified_users', 'create', '{}', '{}', '{}', '*'),
('unified_users', 'read', '{}', '{}', '{}', '*'),
('unified_users', 'update', '{}', '{}', '{}', '*'),
('unified_users', 'delete', '{}', '{}', '{}', '*'),
-- ... (repeat for all collections)

-- Stylist permissions (own data only)
INSERT INTO directus_permissions (collection, action, permissions, validation, presets, fields) VALUES
('unified_users', 'read', '{"user": {"_eq": "$CURRENT_USER"}}', '{}', '{}', 'id,email,first_name,last_name,phone_number,avatar,bio,location_*'),
('unified_users', 'update', '{"user": {"_eq": "$CURRENT_USER"}}', '{}', '{}', 'first_name,last_name,phone_number,avatar,bio,location_*'),
-- ... (continue for all stylist permissions)

-- Client permissions (own data + public stylist data)
INSERT INTO directus_permissions (collection, action, permissions, validation, presets, fields) VALUES
('unified_users', 'read', '{"user": {"_eq": "$CURRENT_USER"}}', '{}', '{}', 'id,email,first_name,last_name,phone_number,avatar'),
('unified_users', 'update', '{"user": {"_eq": "$CURRENT_USER"}}', '{}', '{}', 'first_name,last_name,phone_number,avatar'),
-- ... (continue for all client permissions)

-- Public permissions (read-only, limited fields)
INSERT INTO directus_permissions (collection, action, permissions, validation, presets, fields) VALUES
('stylists', 'read', '{}', '{}', '{}', 'id,business_name,business_address,ratings,bio,specialties'),
('stylist_services', 'read', '{}', '{}', '{}', 'id,service_name,description,price,duration'),
-- ... (continue for all public permissions)
```

---

## **🎯 ROLE ASSIGNMENT STRATEGY**

### **User Type → Role Mapping**
- **Admin Users** → Administrator Role
- **Stylist Users** → Stylist Role  
- **Client Users** → Client Role
- **Moderator Users** → Moderator Role
- **Unauthenticated** → Public Role

### **Dynamic Role Assignment**
```javascript
// In Clerk webhook
const userType = attributes.unsafe_metadata.userType || 'client';
const roleId = {
  'admin': 'admin-role-id',
  'stylist': 'stylist-role-id', 
  'client': 'client-role-id',
  'moderator': 'moderator-role-id'
}[userType] || 'client-role-id';
```

---

## **✅ SUMMARY**

### **Stylist App Access: YES**
- ✅ **Profile Management** - Update business information
- ✅ **Service Management** - Manage services and pricing
- ✅ **Portfolio Management** - Upload and manage work samples
- ✅ **Booking Management** - View and manage appointments
- ✅ **Analytics Access** - View performance metrics
- ✅ **Client Communication** - Respond to messages and reviews

### **Role Structure:**
1. **Administrator** - Full system access
2. **Stylist** - Business management access
3. **Client** - Booking and review access
4. **Moderator** - Content moderation access
5. **Public** - Read-only public access

### **Security Features:**
- ✅ **Role-based access control**
- ✅ **Field-level permissions**
- ✅ **Own data restrictions**
- ✅ **Public data limitations**
- ✅ **Admin-only functions protected**

This structure provides **secure, scalable, and maintainable** access control for all user types in your Directus system.
