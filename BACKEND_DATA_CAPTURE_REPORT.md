# Strandly Backend Data Capture & API Endpoints Report

## 📊 **Executive Summary**

This report provides a comprehensive analysis of the data fields captured from users and the API endpoints for both stylist and client users in the Strandly platform.

---

## 🎯 **User Types & Data Capture**

### **1. STYLIST USERS**

#### **Data Fields Captured:**

**Personal Information:**
- `first_name` (string) - First name
- `last_name` (string) - Last name  
- `phone_number` (E164Number) - International phone number with country code
- `avatar` (File) - Profile picture upload

**Professional Information:**
- `location` (string) - Business location address
- `location_details` (object) - Structured location data:
  - `address` (string) - Full address
  - `city` (string) - City name
  - `country` (string) - Country name
  - `latitude` (number) - GPS latitude
  - `longitude` (number) - GPS longitude
- `experience` (string) - Years of experience
- `head_line` (string) - Professional headline/tagline

**Specialties & Bio:**
- `specialties` (array) - Selected service specialties (from services collection)
- `bio` (string) - Professional biography/description

**Images & Portfolio:**
- `cover_image` (File) - Business cover photo
- `portfolio` (File[]) - Portfolio images array

#### **Stylist Onboarding Flow:**
1. **PersonalPage** → Personal info + avatar
2. **ProfessionalPage** → Location + experience + headline
3. **SpecialtiesPage** → Service specialties selection
4. **BioPage** → Professional biography
5. **SignupPage** → Clerk account creation
6. **ImagesPage** → Cover image + portfolio upload + final sync

---

### **2. CLIENT USERS**

#### **Data Fields Captured:**

**Hair Profile:**
- `hair_type` (string) - Hair type (e.g., "4C", "3B")
- `hair_concerns` (string) - Hair concerns (e.g., "dryness", "breakage")
- `phone` (E164Number) - International phone number

**Style Preferences:**
- `favorite_styles` (string) - Text description of preferred styles

#### **Client Onboarding Flow:**
1. **Step 1** → Hair profile + phone number
2. **Step 2** → Style preferences
3. **Submit** → Directus client creation + Clerk metadata update

---

## 🗄️ **Directus Collections & Data Models**

### **Core Collections:**

#### **1. `users` Collection**
```typescript
{
  id: string;
  email: string;
  role: number; // 1=stylist, 2=client
  status: string;
  clerk_user_id?: string;
  first_name?: string;
  last_name?: string;
  avatar?: string;
  verified: boolean;
  date_created: string;
}
```

#### **2. `profiles` Collection**
```typescript
{
  id: number;
  user_id: number;
  first_name: string;
  last_name: string;
  phone_number?: string;
  bio?: string;
  profile_picture?: string;
  location?: string;
  gender?: string;
  status: string;
  date_created: string;
  date_updated: string;
}
```

#### **3. `stylists` Collection**
```typescript
{
  id: number;
  profile: number; // Links to profiles.id
  business_name: string;
  business_address: string;
  business_phone: string;
  business_email: string;
  location_address: string;
  location_city: string;
  location_country: string;
  location_latitude: string;
  location_longitude: string;
  years_experience: string;
  specialties: string; // Comma-separated
  bio: string;
  headline: string;
  is_featured: boolean;
  ratings: number;
  cover_image?: string;
  created_at: string;
  updated_at: string;
}
```

#### **4. `clients` Collection**
```typescript
{
  id: number;
  user: number; // Links to users.id
  hair_type: string;
  hair_concerns: string;
  favorite_styles: string;
  phone: string;
}
```

#### **5. `services` Collection**
```typescript
{
  id: number;
  name: string;
  description: string;
  price: string;
  duration: string;
  service_category: string;
  tags: string;
  is_popular: boolean;
  display_order: number;
  is_active: boolean;
}
```

#### **6. `skills` Collection** (Stylist-Service Relationships)
```typescript
{
  id: number;
  stylists_id: number;
  services_id: number;
}
```

#### **7. `portfolio` Collection**
```typescript
{
  id: number;
  stylists_id: number;
  directus_files_id: string;
}
```

---

## 🔌 **API Endpoints**

### **Stylist Endpoints:**

#### **Data Fetching:**
- `GET /items/stylists` - Fetch all stylists
- `GET /items/stylists?filter={id:{_eq:"X"}}` - Fetch specific stylist
- `GET /items/services` - Fetch all services
- `GET /items/skills?filter={stylists_id:{_eq:"X"}}` - Fetch stylist services
- `GET /items/portfolio?filter={stylists_id:{_eq:"X"}}` - Fetch stylist portfolio
- `GET /items/reviews?filter={stylist_id:{_eq:"X"}}` - Fetch stylist reviews

#### **Data Creation/Updates:**
- `POST /items/users` - Create user account
- `POST /items/profiles` - Create user profile
- `POST /items/stylists` - Create stylist record
- `PUT /items/stylists/{id}` - Update stylist record
- `POST /items/portfolio` - Upload portfolio images
- `POST /items/skills` - Link stylist to services

### **Client Endpoints:**

#### **Data Fetching:**
- `GET /items/profiles?filter={user_id:{_eq:"X"}}` - Fetch client profile
- `GET /items/clients?filter={user:{_eq:"X"}}` - Fetch client data

#### **Data Creation/Updates:**
- `POST /items/users` - Create user account
- `POST /items/profiles` - Create user profile
- `POST /items/clients` - Create client record
- `PUT /items/profiles/{id}` - Update client profile

---

## 🔄 **Data Synchronization Flow**

### **Stylist Sync Process:**
1. **Clerk Account Creation** → User signs up via Clerk
2. **Directus User Creation** → User record created in `users` collection
3. **Profile Creation** → Profile record created in `profiles` collection
4. **Stylist Record Creation** → Business record created in `stylists` collection
5. **Image Upload** → Avatar, cover image, and portfolio uploaded
6. **Service Linking** → Stylist linked to selected services via `skills` collection
7. **Metadata Update** → Clerk user metadata updated with userType

### **Client Sync Process:**
1. **Clerk Account Creation** → User signs up via Clerk
2. **Directus User Creation** → User record created in `users` collection
3. **Profile Creation** → Profile record created in `profiles` collection
4. **Client Record Creation** → Hair profile created in `clients` collection
5. **Metadata Update** → Clerk user metadata updated with userType

---

## 🛠️ **Technical Implementation**

### **Authentication:**
- **Primary**: Clerk for user authentication
- **Secondary**: Directus for data storage and management
- **Sync**: Custom `StylistSyncService` for data synchronization

### **Data Storage:**
- **Local Storage**: Onboarding data temporarily stored in `localStorage`
- **Persistence**: Final data synced to Directus collections
- **Images**: Uploaded to Directus file storage

### **Error Handling:**
- **Fallback Collections**: Tries multiple collections if permissions fail
- **Graceful Degradation**: Continues with Clerk-only if Directus fails
- **User Feedback**: Toast notifications for success/error states

---

## 📋 **Current Issues & Recommendations**

### **Issues Identified:**
1. **Permission Errors**: 403 Forbidden errors when creating users
2. **Collection Access**: Some collections may not have proper permissions
3. **Data Consistency**: Potential sync failures between Clerk and Directus

### **Recommendations:**
1. **Fix Directus Permissions**: Enable Create/Read/Update permissions for all collections
2. **Implement Retry Logic**: Add retry mechanisms for failed syncs
3. **Add Data Validation**: Validate data before syncing to Directus
4. **Monitor Sync Status**: Add logging and monitoring for sync operations

---

## 🎯 **Summary**

The Strandly platform captures comprehensive data from both stylist and client users through a multi-step onboarding process. The data is synchronized between Clerk (authentication) and Directus (data storage) using custom services. The main challenge is ensuring proper permissions and reliable data synchronization between the two systems.

**Total Data Fields Captured:**
- **Stylists**: 15+ fields across personal, professional, and portfolio data
- **Clients**: 4 fields for hair profile and preferences
- **API Endpoints**: 15+ endpoints for data fetching and manipulation
- **Collections**: 7 main Directus collections for data organization
