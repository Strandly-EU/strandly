# 🔄 **OPTIMAL CLERK-DIRECTUS SYNC STRATEGY**

## **🎯 CURRENT STATE ANALYSIS**

### **✅ What's Working:**
- Clerk webhook creates users in Directus
- Basic user data sync (email, name, user type)
- Stylist onboarding sync via `StylistSyncService`
- Image upload and linking

### **❌ Current Issues:**
1. **Fragmented Data Model**: Multiple conflicting user systems
2. **Inconsistent ID Strategy**: UUID vs Integer mismatches
3. **Broken Relationships**: Foreign key constraints failing
4. **Missing Data**: Not syncing all required fields
5. **No Error Recovery**: Failed syncs leave orphaned data
6. **No Real-time Updates**: Changes in Clerk don't sync to Directus

---

## **🚀 OPTIMAL SYNC STRATEGY**

### **1. UNIFIED DATA MODEL APPROACH**

**Core Principle:** Single source of truth with Clerk as the primary authentication system

```typescript
// Unified User Flow
Clerk User → user_profiles → stylist_profiles/client_profiles
```

### **2. COMPREHENSIVE WEBHOOK HANDLING**

**Events to Handle:**
- `user.created` - Create complete user profile
- `user.updated` - Sync profile changes
- `user.deleted` - Soft delete with data retention
- `session.created` - Track login activity
- `session.ended` - Update last activity

### **3. BIDIRECTIONAL SYNC STRATEGY**

**Clerk → Directus (Primary):**
- Real-time webhook updates
- Profile completion tracking
- Metadata synchronization

**Directus → Clerk (Secondary):**
- Profile updates from Directus
- Business data changes
- Image uploads

---

## **📋 IMPLEMENTATION PLAN**

### **Phase 1: Enhanced Webhook Handler**

```typescript
// api/enhanced-clerk-webhook.js
export default async function handler(req, res) {
  const eventType = evt.type;
  
  switch (eventType) {
    case 'user.created':
      await handleUserCreated(evt.data);
      break;
    case 'user.updated':
      await handleUserUpdated(evt.data);
      break;
    case 'user.deleted':
      await handleUserDeleted(evt.data);
      break;
    case 'session.created':
      await handleSessionCreated(evt.data);
      break;
  }
}
```

### **Phase 2: Unified User Creation**

```typescript
async function handleUserCreated(userData) {
  // 1. Create user_profiles record
  const unifiedUser = await createUnifiedUser(userData);
  
  // 2. Create role-specific profile
  if (userData.userType === 'stylist') {
    await createStylistProfile(unifiedUser.id, userData);
  } else {
    await createClientProfile(unifiedUser.id, userData);
  }
  
  // 3. Set up default preferences
  await setupDefaultPreferences(unifiedUser.id, userData.userType);
  
  // 4. Initialize business hours (for stylists)
  if (userData.userType === 'stylist') {
    await setupDefaultBusinessHours(unifiedUser.id);
  }
}
```

### **Phase 3: Real-time Sync Service**

```typescript
// src/lib/clerk-directus-sync.ts
export class ClerkDirectusSync {
  // Sync user updates from Clerk to Directus
  static async syncUserUpdate(clerkUser: any) {
    await this.updateUnifiedUser(clerkUser);
    await this.updateRoleProfile(clerkUser);
    await this.updateMetadata(clerkUser);
  }
  
  // Sync profile updates from Directus to Clerk
  static async syncProfileUpdate(userId: string, profileData: any) {
    await this.updateClerkMetadata(userId, profileData);
    await this.updateClerkProfile(userId, profileData);
  }
}
```

### **Phase 4: Error Recovery & Retry Logic**

```typescript
// src/lib/sync-error-handler.ts
export class SyncErrorHandler {
  static async handleSyncError(error: any, context: any) {
    // Log error with context
    await this.logSyncError(error, context);
    
    // Attempt retry with exponential backoff
    await this.retrySync(context);
    
    // Notify admin if critical
    if (this.isCriticalError(error)) {
      await this.notifyAdmin(error, context);
    }
  }
}
```

---

## **🔧 TECHNICAL IMPLEMENTATION**

### **1. Enhanced Webhook Handler**

```typescript
// api/clerk-webhook-enhanced.js
import { Webhook } from 'svix';
import { createDirectus, rest, createItem, updateItem, readItems } from '@directus/sdk';

const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest());

export default async function handler(req, res) {
  // Webhook verification
  const evt = await verifyWebhook(req);
  
  try {
    switch (evt.type) {
      case 'user.created':
        await handleUserCreated(evt.data);
        break;
      case 'user.updated':
        await handleUserUpdated(evt.data);
        break;
      case 'user.deleted':
        await handleUserDeleted(evt.data);
        break;
      case 'session.created':
        await handleSessionCreated(evt.data);
        break;
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Webhook processing failed:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
}

async function handleUserCreated(userData) {
  const { id, email_addresses, first_name, last_name, unsafe_metadata } = userData;
  const email = email_addresses[0].email_address;
  const userType = unsafe_metadata?.userType || 'client';
  
  // Create unified user
  const unifiedUser = await directus.request(createItem('user_profiles', {
    id: id, // Use Clerk user ID as primary key
    email: email,
    first_name: first_name,
    last_name: last_name,
    user_type: userType,
    status: 'active',
    created_at: new Date().toISOString(),
    last_login: new Date().toISOString(),
    // Client-specific fields
    gender: unsafe_metadata?.gender || null,
    profile_picture_url: unsafe_metadata?.profile_picture_url || null,
    favorite_stylists: [],
    appointment_history: [],
    product_orders: [],
    notification_preferences: {
      email: true,
      sms: false,
      push: true
    },
    language_preference: 'en',
    privacy_settings: {
      profile_visibility: 'public',
      data_sharing: 'limited'
    }
  }));
  
  // Create role-specific profile
  if (userType === 'stylist') {
    await createStylistProfile(id, userData);
  } else {
    await createClientProfile(id, userData);
  }
}

async function createStylistProfile(userId, userData) {
  const { first_name, last_name, unsafe_metadata } = userData;
  
  await directus.request(createItem('stylist_profiles', {
    user_id: userId,
    business_name: unsafe_metadata?.business_name || `${first_name} ${last_name} Studio`,
    stylist_name: `${first_name} ${last_name}`,
    years_experience: unsafe_metadata?.years_experience || 0,
    experience_description: unsafe_metadata?.experience_description || 'Professional stylist',
    achievements: [],
    total_bookings: 0,
    is_top_rated: false,
    status: 'pending', // Requires profile completion
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }));
  
  // Set up default business hours
  await setupDefaultBusinessHours(userId);
}

async function createClientProfile(userId, userData) {
  await directus.request(createItem('client_profiles', {
    user_id: userId,
    preferences: {
      preferred_services: [],
      budget_range: 'medium',
      location_preference: 'nearby'
    },
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }));
}

async function setupDefaultBusinessHours(userId) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  for (const day of days) {
    await directus.request(createItem('stylist_business_hours', {
      stylist_id: userId,
      day_of_week: day,
      is_open: day !== 'Sunday', // Closed on Sunday by default
      opening_time: '09:00:00',
      closing_time: '18:00:00',
      allows_early_requests: false,
      allows_late_requests: false,
      allows_special_day_requests: false
    }));
  }
}
```

### **2. Real-time Sync Service**

```typescript
// src/lib/clerk-directus-sync.ts
import { createDirectus, rest, updateItem, readItem } from '@directus/sdk';
import { useUser } from '@clerk/nextjs';

const directus = createDirectus(process.env.VITE_DIRECTUS_URL).with(rest());

export class ClerkDirectusSync {
  /**
   * Sync user updates from Clerk to Directus
   */
  static async syncUserUpdate(clerkUser: any) {
    try {
      // Update unified user
      await directus.request(updateItem('user_profiles', clerkUser.id, {
        first_name: clerkUser.firstName,
        last_name: clerkUser.lastName,
        email: clerkUser.primaryEmailAddress?.emailAddress,
        last_login: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));
      
      // Update role-specific profile
      const userType = clerkUser.publicMetadata?.userType;
      if (userType === 'stylist') {
        await this.updateStylistProfile(clerkUser);
      } else {
        await this.updateClientProfile(clerkUser);
      }
      
      console.log('✅ User sync completed');
    } catch (error) {
      console.error('❌ User sync failed:', error);
      throw error;
    }
  }
  
  /**
   * Sync profile updates from Directus to Clerk
   */
  static async syncProfileUpdate(userId: string, profileData: any) {
    try {
      // Update Clerk metadata
      await this.updateClerkMetadata(userId, profileData);
      
      // Update Clerk profile
      await this.updateClerkProfile(userId, profileData);
      
      console.log('✅ Profile sync completed');
    } catch (error) {
      console.error('❌ Profile sync failed:', error);
      throw error;
    }
  }
  
  private static async updateStylistProfile(clerkUser: any) {
    const metadata = clerkUser.publicMetadata;
    
    await directus.request(updateItem('stylist_profiles', clerkUser.id, {
      stylist_name: `${clerkUser.firstName} ${clerkUser.lastName}`,
      business_name: metadata?.business_name,
      years_experience: metadata?.years_experience,
      experience_description: metadata?.experience_description,
      updated_at: new Date().toISOString()
    }));
  }
  
  private static async updateClientProfile(clerkUser: any) {
    const metadata = clerkUser.publicMetadata;
    
    await directus.request(updateItem('client_profiles', clerkUser.id, {
      preferences: metadata?.preferences || {},
      updated_at: new Date().toISOString()
    }));
  }
  
  private static async updateClerkMetadata(userId: string, profileData: any) {
    // This would require Clerk's server-side API
    // Implementation depends on your setup
  }
}
```

### **3. Error Recovery System**

```typescript
// src/lib/sync-error-handler.ts
export class SyncErrorHandler {
  private static retryAttempts = new Map<string, number>();
  private static maxRetries = 3;
  
  static async handleSyncError(error: any, context: any) {
    const errorId = this.generateErrorId(context);
    const attempts = this.retryAttempts.get(errorId) || 0;
    
    // Log error
    await this.logSyncError(error, context);
    
    // Retry if under limit
    if (attempts < this.maxRetries) {
      this.retryAttempts.set(errorId, attempts + 1);
      await this.retrySync(context);
    } else {
      // Notify admin
      await this.notifyAdmin(error, context);
    }
  }
  
  private static async retrySync(context: any) {
    const delay = Math.pow(2, this.retryAttempts.get(this.generateErrorId(context)) || 0) * 1000;
    
    setTimeout(async () => {
      try {
        await this.performSync(context);
      } catch (error) {
        await this.handleSyncError(error, context);
      }
    }, delay);
  }
  
  private static async logSyncError(error: any, context: any) {
    // Log to your preferred logging service
    console.error('Sync Error:', {
      error: error.message,
      context,
      timestamp: new Date().toISOString()
    });
  }
  
  private static async notifyAdmin(error: any, context: any) {
    // Send notification to admin
    console.error('Critical sync error requiring admin attention:', {
      error: error.message,
      context
    });
  }
}
```

---

## **🎯 BENEFITS OF OPTIMAL SYNC STRATEGY**

### **✅ Data Consistency**
- Single source of truth with Clerk
- Real-time synchronization
- Automatic conflict resolution

### **✅ User Experience**
- Seamless onboarding flow
- Instant profile updates
- No data loss during sync

### **✅ Developer Experience**
- Clear sync patterns
- Comprehensive error handling
- Easy debugging and monitoring

### **✅ Scalability**
- Handles high user volumes
- Efficient database operations
- Optimized webhook processing

---

## **🚀 IMPLEMENTATION TIMELINE**

### **Week 1: Foundation**
- Enhanced webhook handler
- Unified user creation
- Basic error handling

### **Week 2: Real-time Sync**
- Bidirectional sync service
- Profile update handling
- Session tracking

### **Week 3: Error Recovery**
- Retry logic implementation
- Admin notifications
- Monitoring dashboard

### **Week 4: Testing & Optimization**
- Comprehensive testing
- Performance optimization
- Production deployment

---

## **📊 MONITORING & METRICS**

### **Key Metrics to Track:**
- Sync success rate
- Sync latency
- Error frequency
- User completion rates
- Data consistency

### **Alerts to Set Up:**
- Sync failures
- High error rates
- Data inconsistencies
- Performance degradation

**This optimal sync strategy ensures smooth, reliable, and scalable synchronization between Clerk and Directus!** 🚀
