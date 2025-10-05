# 🏗️ **Stylist Profile & Clerk User Creation - Complete Analysis**

## **📁 Files Responsible for Stylist Creation**

### **1. Frontend Signup Flow**

#### **`src/pages/onboarding/stylist/SignupPage.tsx`**
- **Purpose**: Clerk authentication signup page
- **Key Function**: `SignUp` component from `@clerk/clerk-react`
- **Data Flow**: 
  - User fills out Clerk signup form
  - Clerk creates user account
  - Redirects to `/onboarding/stylist/images`

#### **`src/pages/onboarding/stylist/ImagesPage.tsx`**
- **Purpose**: Final step of stylist onboarding
- **Key Functions**:
  - `handleSubmit()` - Main signup completion function
  - `useEffect()` - Background retry mechanism for failed signups
- **Data Flow**:
  - Collects onboarding data from localStorage
  - Calls `SimpleSignupService.createStylistUser()`
  - Handles success/error states with user-friendly messages

### **2. Core Signup Service**

#### **`src/lib/simple-signup-service.ts`**
- **Purpose**: Main service for creating stylist users and profiles
- **Key Functions**:
  - `createStylistUser()` - Main entry point with retry logic
  - `createStylistUserWithRetry()` - Retry mechanism (3 attempts)
  - `isRetryableError()` - Smart error detection
  - `queueFailedSignup()` - Queue failed signups for later retry
  - `retryFailedSignups()` - Background retry mechanism
- **Data Flow**:
  1. Creates unified user via `simpleDirectusApi.createUnifiedUser()`
  2. Creates stylist profile via `simpleDirectusApi.createStylistProfile()`
  3. Handles retries and error queuing

### **3. Directus API Client**

#### **`src/lib/simple-directus-api.ts`**
- **Purpose**: Direct API calls to Directus backend
- **Key Functions**:
  - `createUnifiedUser()` - Creates user in `unified_users` collection
  - `createStylistProfile()` - Creates profile in `stylist_profiles` collection
  - `createClientProfile()` - Creates profile in `client_profiles` collection
- **Data Flow**:
  - Makes HTTP POST requests to Directus API
  - Handles authentication with Bearer token
  - Returns created records or null on failure

### **4. Clerk Webhook Handler**

#### **`api/clerk-webhook.js`**
- **Purpose**: Handles Clerk user creation events
- **Key Functions**:
  - `handler()` - Main webhook handler
  - Handles `user.created` events
- **Data Flow**:
  1. Receives webhook from Clerk when user is created
  2. Creates unified user in `unified_users` collection
  3. Creates stylist profile in `stylist_profiles` collection
  4. Creates client profile in `client_profiles` collection

### **5. Legacy Sync Service**

#### **`src/lib/stylist-sync.ts`**
- **Purpose**: Legacy synchronization service (partially used)
- **Key Functions**:
  - `syncStylistData()` - Complete stylist data sync
  - `createOrUpdateProfile()` - Create/update user profile
  - `createOrUpdateStylist()` - Create/update stylist record
- **Status**: Legacy - being replaced by `SimpleSignupService`

## **🔄 Complete Creation Flow**

### **Method 1: Manual Signup Flow (Primary)**

```
1. User visits /onboarding/stylist/signup
   ↓
2. Clerk SignUp component creates user account
   ↓
3. User redirected to /onboarding/stylist/images
   ↓
4. ImagesPage.handleSubmit() called
   ↓
5. SimpleSignupService.createStylistUser() called
   ↓
6. simpleDirectusApi.createUnifiedUser() - Creates in unified_users
   ↓
7. simpleDirectusApi.createStylistProfile() - Creates in stylist_profiles
   ↓
8. User redirected to /search
```

### **Method 2: Clerk Webhook Flow (Backup)**

```
1. Clerk user.created webhook triggered
   ↓
2. api/clerk-webhook.js handler() called
   ↓
3. Creates unified user in unified_users
   ↓
4. Creates stylist profile in stylist_profiles
   ↓
5. Creates client profile in client_profiles (if client)
```

## **🗂️ Database Collections Used**

### **`unified_users` Collection**
- **Purpose**: Central user table for all user types
- **Key Fields**:
  - `id` (UUID) - Primary key, matches Clerk user ID
  - `email` - User email address
  - `first_name`, `last_name` - User names
  - `user_type` - 'stylist', 'client', or 'admin'
  - `status` - 'active', 'inactive', 'suspended'
  - `phone_number` - User phone number
  - `bio` - User biography
  - `created_at`, `updated_at` - Timestamps

### **`stylist_profiles` Collection**
- **Purpose**: Stylist-specific business information
- **Key Fields**:
  - `id` (UUID) - Primary key
  - `unified_user_id` (UUID) - Foreign key to unified_users
  - `business_name` - Stylist business name
  - `stylist_name` - Stylist display name
  - `business_address` - Business location
  - `business_phone`, `business_email` - Contact info
  - `ratings` - Average rating
  - `badges` - Array of specialties
  - `is_featured`, `is_verified`, `is_top_rated` - Status flags
  - `status` - Profile status
  - `created_at`, `updated_at` - Timestamps

### **`client_profiles` Collection**
- **Purpose**: Client-specific preferences and data
- **Key Fields**:
  - `id` (UUID) - Primary key
  - `unified_user_id` (UUID) - Foreign key to unified_users
  - `preferences` - JSON object with client preferences
  - `booking_history` - Array of past bookings
  - `favorite_stylists` - Array of favorite stylist IDs
  - `notification_settings` - JSON object with notification preferences
  - `created_at`, `updated_at` - Timestamps

## **🔧 Key Functions Breakdown**

### **SimpleSignupService.createStylistUser()**
```typescript
// Main entry point with retry logic
static async createStylistUser(
  clerkUser: any,
  onboardingData: SimpleStylistOnboardingData
): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
  return await this.createStylistUserWithRetry(clerkUser, onboardingData, 3);
}
```

### **SimpleSignupService.createStylistUserWithRetry()**
```typescript
// Retry mechanism with exponential backoff
static async createStylistUserWithRetry(
  clerkUser: any,
  onboardingData: SimpleStylistOnboardingData,
  maxRetries: number = 3
): Promise<{ success: boolean; error?: string; retryable?: boolean }> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // 1. Create Unified User
      const unifiedUser = await simpleDirectusApi.createUnifiedUser({...});
      
      // 2. Create Stylist Profile  
      const stylistProfile = await simpleDirectusApi.createStylistProfile({...});
      
      return { success: true };
    } catch (error: any) {
      // Handle retries and error queuing
    }
  }
}
```

### **simpleDirectusApi.createUnifiedUser()**
```typescript
// Creates user in unified_users collection
async createUnifiedUser(userData: {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number: string;
  user_type: 'client' | 'stylist' | 'admin';
  status: string;
  bio?: string;
}): Promise<any> {
  const response = await fetch(`${DIRECTUS_URL}/items/unified_users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`
    },
    body: JSON.stringify(userRecord)
  });
  return response.json();
}
```

### **simpleDirectusApi.createStylistProfile()**
```typescript
// Creates profile in stylist_profiles collection
async createStylistProfile(profileData: {
  unified_user_id: string;
  business_name: string;
  stylist_name: string;
  business_address: string;
  business_phone: string;
  ratings: number;
  badges: string[];
  bio: string;
  head_line: string;
  is_featured: boolean;
  is_verified: boolean;
  is_top_rated: boolean;
  status: string;
}): Promise<any> {
  const response = await fetch(`${DIRECTUS_URL}/items/stylist_profiles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DIRECTUS_TOKEN}`
    },
    body: JSON.stringify(profileRecord)
  });
  return response.json();
}
```

## **🚨 Error Handling & Retry Logic**

### **Retryable Errors**
- 503 Service Unavailable
- 502 Bad Gateway  
- 504 Gateway Timeout
- "Under pressure" messages
- Network timeouts
- Connection errors

### **Non-Retryable Errors**
- 401 Unauthorized (invalid token)
- 403 Forbidden (permission denied)
- 400 Bad Request (invalid data)
- Validation errors

### **Retry Strategy**
1. **3 attempts** with exponential backoff (2s, 4s, 6s)
2. **Queue failed signups** for background retry
3. **Background retry** every 30 seconds
4. **User-friendly messages** for retryable errors
5. **Graceful degradation** - app works even when backend is down

## **📊 Data Flow Summary**

### **Input Data Sources**
1. **Clerk User Object** - From Clerk authentication
2. **Onboarding Data** - From localStorage (collected during signup flow)
3. **Form Data** - From ImagesPage form (cover image, portfolio)

### **Output Data Destinations**
1. **unified_users** - Central user record
2. **stylist_profiles** - Stylist business information
3. **client_profiles** - Client preferences (if client)

### **Data Transformation**
```
Clerk User + Onboarding Data → Unified User Record
Clerk User + Onboarding Data → Stylist Profile Record
Clerk User + Preferences → Client Profile Record (if client)
```

## **🔍 Debugging & Monitoring**

### **Console Logs to Watch**
- `🔄 Creating stylist user and profile... (Attempt X/3)`
- `✅ Stylist user and profile created successfully`
- `❌ Stylist creation failed (Attempt X/3)`
- `📝 Queued failed signup for later retry`
- `🔄 Retrying X failed signups...`

### **LocalStorage Keys**
- `stylistOnboardingData` - Onboarding form data
- `failedSignups` - Queued failed signups for retry

### **API Endpoints Used**
- `POST /items/unified_users` - Create unified user
- `POST /items/stylist_profiles` - Create stylist profile
- `POST /items/client_profiles` - Create client profile

## **🎯 Summary**

The stylist creation process involves **5 main files** and **2 primary flows**:

1. **Manual Signup Flow** (Primary): User → Clerk → ImagesPage → SimpleSignupService → Directus API
2. **Webhook Flow** (Backup): Clerk → Webhook → Directus API

**Key Functions**:
- `SimpleSignupService.createStylistUser()` - Main entry point
- `simpleDirectusApi.createUnifiedUser()` - Creates user record
- `simpleDirectusApi.createStylistProfile()` - Creates stylist profile
- `ImagesPage.handleSubmit()` - Frontend trigger
- `clerk-webhook.js handler()` - Webhook handler

**Database Collections**:
- `unified_users` - Central user data
- `stylist_profiles` - Stylist business information  
- `client_profiles` - Client preferences

The system includes **robust error handling**, **retry logic**, and **graceful degradation** to ensure users can sign up successfully even when the backend is experiencing issues.
