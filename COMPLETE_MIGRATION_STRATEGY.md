# 🚀 **COMPLETE MIGRATION STRATEGY**

## **📊 CURRENT STATE ANALYSIS**

### **Current Fragmented Structure:**
- **4 conflicting user tables** (directus_users, stylists, profiles, users)
- **21 directus_users** records (0% Clerk integration)
- **8 stylists** records (12.5% orphaned)
- **2 profiles** records (legacy system)
- **32 users** records (legacy system)
- **Broken relationships** and data integrity issues

### **Target Unified Structure:**
- **unified_users** - Single source of truth
- **stylist_profiles** - Stylist business data
- **client_profiles** - Client data
- **Clean relationships** with proper foreign keys
- **100% Clerk integration**

---

## **🎯 MIGRATION PHASES**

### **PHASE 1: PREPARATION & BACKUP** ⏱️ *2-4 hours*

#### **1.1 Database Backup**
```bash
# Create full database backup
pg_dump -h your-host -U your-user -d your-database > backup_before_migration.sql

# Create schema-only backup
pg_dump -h your-host -U your-user -d your-database --schema-only > schema_backup.sql
```

#### **1.2 Environment Setup**
```bash
# Create migration branch
git checkout -b feature/unified-user-migration

# Create migration directory
mkdir -p migrations/001-unified-user-structure
```

#### **1.3 Data Analysis**
```sql
-- Analyze current data distribution
SELECT 
  'directus_users' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_type = 'stylist' THEN 1 END) as stylists,
  COUNT(CASE WHEN user_type = 'client' THEN 1 END) as clients,
  COUNT(CASE WHEN clerk_user_id IS NOT NULL THEN 1 END) as with_clerk_id
FROM directus_users
UNION ALL
SELECT 
  'stylists' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN profile IS NOT NULL THEN 1 END) as with_profile,
  COUNT(CASE WHEN clerk_user_id IS NOT NULL THEN 1 END) as with_clerk_id,
  COUNT(CASE WHEN first_name IS NOT NULL THEN 1 END) as with_first_name
FROM stylists;
```

---

### **PHASE 2: NEW STRUCTURE CREATION** ⏱️ *1-2 hours*

#### **2.1 Create New Tables**
```sql
-- Create unified_users table
CREATE TABLE unified_users (
  id UUID PRIMARY KEY,                    -- Clerk user ID
  email VARCHAR NOT NULL UNIQUE,
  first_name VARCHAR,
  last_name VARCHAR,
  phone_number VARCHAR,
  avatar UUID,
  user_type VARCHAR NOT NULL,             -- 'stylist' | 'client'
  status VARCHAR DEFAULT 'active',         -- 'active' | 'inactive' | 'suspended'
  bio TEXT,
  location_address VARCHAR,
  location_city VARCHAR,
  location_country VARCHAR,
  location_latitude DECIMAL,
  location_longitude DECIMAL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  is_verified BOOLEAN DEFAULT FALSE,
  metadata JSONB                          -- Flexible data storage
);

-- Create stylist_profiles table
CREATE TABLE stylist_profiles (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES unified_users(id),
  business_name VARCHAR,
  business_address VARCHAR,
  business_phone VARCHAR,
  business_email VARCHAR,
  years_experience INTEGER,
  specialties TEXT[],
  is_featured BOOLEAN DEFAULT FALSE,
  ratings DECIMAL DEFAULT 5.0,
  total_reviews INTEGER DEFAULT 0,
  availability JSONB,
  social_links JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create client_profiles table
CREATE TABLE client_profiles (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES unified_users(id),
  preferences JSONB,
  booking_history JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### **2.2 Create Indexes**
```sql
-- Performance indexes
CREATE INDEX idx_unified_users_email ON unified_users(email);
CREATE INDEX idx_unified_users_user_type ON unified_users(user_type);
CREATE INDEX idx_unified_users_status ON unified_users(status);
CREATE INDEX idx_stylist_profiles_user_id ON stylist_profiles(user_id);
CREATE INDEX idx_client_profiles_user_id ON client_profiles(user_id);
```

#### **2.3 Create Constraints**
```sql
-- Add constraints
ALTER TABLE unified_users ADD CONSTRAINT check_user_type 
  CHECK (user_type IN ('stylist', 'client'));

ALTER TABLE unified_users ADD CONSTRAINT check_status 
  CHECK (status IN ('active', 'inactive', 'suspended'));
```

---

### **PHASE 3: DATA MIGRATION** ⏱️ *2-3 hours*

#### **3.1 Migrate directus_users → unified_users**
```sql
-- Migrate directus_users data
INSERT INTO unified_users (
  id, email, first_name, last_name, phone_number, avatar,
  user_type, status, bio, location_address, location_city, 
  location_country, location_latitude, location_longitude,
  created_at, updated_at, last_login, is_verified, metadata
)
SELECT 
  id, email, first_name, last_name, phone_number, avatar,
  COALESCE(user_type, 'client') as user_type,
  COALESCE(status, 'active') as status,
  bio, location, NULL as location_address, NULL as location_city,
  NULL as location_country, NULL as location_latitude, NULL as location_longitude,
  COALESCE(last_access, NOW()) as created_at,
  COALESCE(last_access, NOW()) as updated_at,
  last_access as last_login,
  COALESCE(is_verified, false) as is_verified,
  jsonb_build_object(
    'clerk_user_id', clerk_user_id,
    'role', role,
    'tags', tags,
    'auth_data', auth_data
  ) as metadata
FROM directus_users;
```

#### **3.2 Migrate stylists → stylist_profiles**
```sql
-- Migrate stylists data
INSERT INTO stylist_profiles (
  user_id, business_name, business_address, business_phone, business_email,
  years_experience, specialties, is_featured, ratings, total_reviews,
  availability, social_links, created_at, updated_at
)
SELECT 
  s.profile as user_id,
  COALESCE(s.business_name, CONCAT(s.first_name, ' ', s.last_name)) as business_name,
  s.location_address as business_address,
  s.business_phone,
  s.email as business_email,
  NULL as years_experience,
  s.badges as specialties,
  COALESCE(s.is_featured, false) as is_featured,
  COALESCE(s.ratings, 5.0) as ratings,
  0 as total_reviews,
  s.availability,
  jsonb_build_object(
    'instagram', s.social_instagram,
    'tiktok', s.social_tiktok,
    'facebook', s.social_facebook,
    'whatsapp', s.social_whatsapp,
    'website', s.social_website
  ) as social_links,
  COALESCE(s.created_at, NOW()) as created_at,
  COALESCE(s.updated_at, NOW()) as updated_at
FROM stylists s
WHERE s.profile IS NOT NULL;
```

#### **3.3 Migrate profiles → client_profiles**
```sql
-- Migrate profiles data for clients
INSERT INTO client_profiles (
  user_id, preferences, booking_history, created_at, updated_at
)
SELECT 
  p.user_id::uuid as user_id,
  jsonb_build_object(
    'phone_number', p.phone_number,
    'profile_picture', p.profile_picture,
    'bio', p.bio
  ) as preferences,
  jsonb_build_object() as booking_history,
  COALESCE(p.date_created, NOW()) as created_at,
  COALESCE(p.date_updated, NOW()) as updated_at
FROM profiles p
WHERE p.user_id IS NOT NULL;
```

#### **3.4 Data Validation**
```sql
-- Validate migration success
SELECT 
  'unified_users' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_type = 'stylist' THEN 1 END) as stylists,
  COUNT(CASE WHEN user_type = 'client' THEN 1 END) as clients
FROM unified_users
UNION ALL
SELECT 
  'stylist_profiles' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  NULL as clients
FROM stylist_profiles
UNION ALL
SELECT 
  'client_profiles' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  NULL as clients
FROM client_profiles;
```

---

### **PHASE 4: BACKEND CODE UPDATES** ⏱️ *4-6 hours*

#### **4.1 Update Directus API Client**
```typescript
// src/lib/unified-directus-api.ts
export interface UnifiedUser {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  user_type: 'stylist' | 'client';
  status: 'active' | 'inactive' | 'suspended';
  bio?: string;
  location_address?: string;
  location_city?: string;
  location_country?: string;
  location_latitude?: number;
  location_longitude?: number;
  created_at: string;
  updated_at: string;
  last_login?: string;
  is_verified: boolean;
  metadata?: any;
}

export interface StylistProfile {
  id: number;
  user_id: string;
  business_name?: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  years_experience?: number;
  specialties?: string[];
  is_featured: boolean;
  ratings: number;
  total_reviews: number;
  availability?: any;
  social_links?: any;
  created_at: string;
  updated_at: string;
}

export interface ClientProfile {
  id: number;
  user_id: string;
  preferences?: any;
  booking_history?: any;
  created_at: string;
  updated_at: string;
}

// Unified API functions
export const unifiedDirectusApi = {
  // User management
  getUsers: (filters?: any) => get<UnifiedUser[]>('/items/unified_users', filters),
  getUser: (id: string) => get<UnifiedUser[]>(`/items/unified_users`, { filter: { id: { _eq: id } } }),
  updateUser: (id: string, data: Partial<UnifiedUser>) => updateItem('unified_users', id, data),
  
  // Stylist management
  getStylistProfiles: (filters?: any) => get<StylistProfile[]>('/items/stylist_profiles', filters),
  getStylistProfile: (userId: string) => get<StylistProfile[]>(`/items/stylist_profiles`, { 
    filter: { user_id: { _eq: userId } } 
  }),
  updateStylistProfile: (id: number, data: Partial<StylistProfile>) => updateItem('stylist_profiles', id, data),
  
  // Client management
  getClientProfiles: (filters?: any) => get<ClientProfile[]>('/items/client_profiles', filters),
  getClientProfile: (userId: string) => get<ClientProfile[]>(`/items/client_profiles`, { 
    filter: { user_id: { _eq: userId } } 
  }),
  updateClientProfile: (id: number, data: Partial<ClientProfile>) => updateItem('client_profiles', id, data),
  
  // Search and filtering
  searchStylists: (query: string, location?: string) => get<StylistProfile[]>('/items/stylist_profiles', {
    filter: {
      _or: [
        { business_name: { _icontains: query } },
        { specialties: { _contains: query } }
      ]
    }
  })
};
```

#### **4.2 Update Clerk Webhook**
```javascript
// api/clerk-webhook.js
export default async function handler(req, res) {
  // ... existing webhook logic ...
  
  if (eventType === 'user.created') {
    try {
      const email = attributes.email_addresses[0].email_address;
      const userType = attributes.unsafe_metadata.userType || 'client';
      
      console.log(`Creating user: ${email}, type: ${userType}`);

      // Create unified user
      const unifiedUser = await directus.request(createItem('unified_users', {
        id: id, // Use Clerk user ID as primary key
        email: email,
        first_name: attributes.first_name,
        last_name: attributes.last_name,
        user_type: userType,
        status: 'active',
        is_verified: attributes.email_addresses[0].verification?.status === 'verified'
      }));

      // Create role-specific profile
      if (userType === 'stylist') {
        await directus.request(createItem('stylist_profiles', {
          user_id: id,
          business_name: `${attributes.first_name} ${attributes.last_name}`,
          is_featured: false,
          ratings: 5.0,
          total_reviews: 0
        }));
      } else if (userType === 'client') {
        await directus.request(createItem('client_profiles', {
          user_id: id,
          preferences: {},
          booking_history: {}
        }));
      }

      console.log(`Successfully created ${userType} user: ${email}`);
      return res.status(200).json({ message: 'User created successfully' });
    } catch (error) {
      console.error('Error creating user in Directus:', error);
      return res.status(500).json({ error: 'Error creating user' });
    }
  }
}
```

#### **4.3 Update StylistSyncService**
```typescript
// src/lib/stylist-sync.ts
export class StylistSyncService {
  static async syncStylistData(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; stylistId?: string; error?: string }> {
    try {
      console.log('🔄 Starting unified stylist data sync...');
      
      // Step 1: Update unified user
      const userResult = await this.updateUnifiedUser(clerkUser, onboardingData);
      if (!userResult.success) {
        throw new Error(userResult.error);
      }
      
      // Step 2: Update stylist profile
      const stylistResult = await this.updateStylistProfile(
        clerkUser.id,
        onboardingData
      );
      if (!stylistResult.success) {
        throw new Error(stylistResult.error);
      }
      
      // Step 3: Upload and link images
      if (onboardingData.avatar || onboardingData.cover_image || onboardingData.portfolio) {
        await this.uploadAndLinkImages(stylistResult.stylistId!, onboardingData);
      }
      
      console.log('✅ Unified stylist data sync successful');
      return { success: true, stylistId: stylistResult.stylistId };
      
    } catch (error: any) {
      console.error('❌ Stylist data sync failed:', error);
      return { success: false, error: error.message };
    }
  }
  
  private static async updateUnifiedUser(
    clerkUser: any,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const userData = {
        first_name: onboardingData.first_name,
        last_name: onboardingData.last_name,
        phone_number: onboardingData.phone_number,
        bio: onboardingData.bio,
        location_address: onboardingData.location_details?.address,
        location_city: onboardingData.location_details?.city,
        location_country: onboardingData.location_details?.country,
        location_latitude: onboardingData.location_details?.latitude,
        location_longitude: onboardingData.location_details?.longitude,
        user_type: 'stylist',
        status: 'active'
      };
      
      await directus.request(updateItem('unified_users', clerkUser.id, userData));
      console.log('📝 Updated unified user:', clerkUser.id);
      
      return { success: true };
    } catch (error: any) {
      console.error('❌ Unified user update failed:', error);
      return { success: false, error: error.message };
    }
  }
  
  private static async updateStylistProfile(
    userId: string,
    onboardingData: StylistOnboardingData
  ): Promise<{ success: boolean; stylistId?: string; error?: string }> {
    try {
      // Check if stylist profile exists
      const existingProfiles = await directus.request(
        readItems('stylist_profiles', {
          filter: { user_id: { _eq: userId } }
        })
      );
      
      const stylistData = {
        user_id: userId,
        business_name: `${onboardingData.first_name} ${onboardingData.last_name}`,
        business_address: onboardingData.location_details?.address,
        business_phone: onboardingData.phone_number,
        years_experience: parseInt(onboardingData.experience) || 0,
        specialties: onboardingData.specialties,
        bio: onboardingData.bio,
        is_featured: false,
        ratings: 5.0,
        total_reviews: 0
      };
      
      let stylistId: string;
      
      if (existingProfiles.length > 0) {
        stylistId = existingProfiles[0].id;
        await directus.request(updateItem('stylist_profiles', stylistId, stylistData));
        console.log('📝 Updated existing stylist profile:', stylistId);
      } else {
        const newProfile = await directus.request(createItem('stylist_profiles', stylistData));
        stylistId = newProfile.id;
        console.log('✨ Created new stylist profile:', stylistId);
      }
      
      return { success: true, stylistId };
    } catch (error: any) {
      console.error('❌ Stylist profile update failed:', error);
      return { success: false, error: error.message };
    }
  }
}
```

#### **4.4 Update Frontend Components**
```typescript
// src/components/search/UnifiedStylistGrid.tsx
import { unifiedDirectusApi } from '@/lib/unified-directus-api';

export const UnifiedStylistGrid = ({ 
  columns = 4, 
  query, 
  location, 
  selectedServices = [],
  priceRange = [20, 300],
  sortBy = "relevance",
  onSortChange
}: UnifiedStylistGridProps) => {
  const { data: stylistProfiles = [], isLoading, isError } = useQuery({
    queryKey: ['unified-stylists', { query, location, selectedServices, priceRange }],
    queryFn: async () => {
      const [stylists, users] = await Promise.all([
        unifiedDirectusApi.getStylistProfiles(),
        unifiedDirectusApi.getUsers()
      ]);
      
      // Join stylist profiles with user data
      return stylists.map(stylist => {
        const user = users.find(u => u.id === stylist.user_id);
        return {
          ...stylist,
          user: user
        };
      });
    },
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
  });

  // ... rest of component logic
};
```

---

### **PHASE 5: TESTING & VALIDATION** ⏱️ *2-3 hours*

#### **5.1 Data Integrity Tests**
```sql
-- Test data integrity
SELECT 
  'orphaned_stylists' as test_name,
  COUNT(*) as count
FROM stylist_profiles sp
LEFT JOIN unified_users u ON sp.user_id = u.id
WHERE u.id IS NULL
UNION ALL
SELECT 
  'orphaned_clients' as test_name,
  COUNT(*) as count
FROM client_profiles cp
LEFT JOIN unified_users u ON cp.user_id = u.id
WHERE u.id IS NULL
UNION ALL
SELECT 
  'missing_stylist_profiles' as test_name,
  COUNT(*) as count
FROM unified_users u
LEFT JOIN stylist_profiles sp ON u.id = sp.user_id
WHERE u.user_type = 'stylist' AND sp.user_id IS NULL;
```

#### **5.2 API Testing**
```typescript
// tests/api/unified-api.test.ts
describe('Unified API', () => {
  test('should fetch users', async () => {
    const users = await unifiedDirectusApi.getUsers();
    expect(users).toBeDefined();
    expect(Array.isArray(users)).toBe(true);
  });
  
  test('should fetch stylist profiles', async () => {
    const stylists = await unifiedDirectusApi.getStylistProfiles();
    expect(stylists).toBeDefined();
    expect(Array.isArray(stylists)).toBe(true);
  });
  
  test('should create user', async () => {
    const userData = {
      id: 'test-user-id',
      email: 'test@example.com',
      first_name: 'Test',
      last_name: 'User',
      user_type: 'client',
      status: 'active'
    };
    
    const result = await unifiedDirectusApi.createUser(userData);
    expect(result).toBeDefined();
  });
});
```

#### **5.3 Frontend Testing**
```typescript
// tests/components/UnifiedStylistGrid.test.tsx
import { render, screen } from '@testing-library/react';
import { UnifiedStylistGrid } from '@/components/search/UnifiedStylistGrid';

describe('UnifiedStylistGrid', () => {
  test('should render stylist cards', async () => {
    render(<UnifiedStylistGrid />);
    
    // Wait for data to load
    await screen.findByText('Loading...');
    
    // Check if stylist cards are rendered
    const stylistCards = await screen.findAllByTestId('stylist-card');
    expect(stylistCards.length).toBeGreaterThan(0);
  });
});
```

---

### **PHASE 6: DEPLOYMENT & CLEANUP** ⏱️ *1-2 hours*

#### **6.1 Production Deployment**
```bash
# Deploy to production
git add .
git commit -m "feat: implement unified user structure"
git push origin feature/unified-user-migration

# Deploy to production
npm run build
npm run deploy:production
```

#### **6.2 Remove Old Tables**
```sql
-- Remove old tables after successful migration
DROP TABLE IF EXISTS stylists CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
```

#### **6.3 Update Documentation**
```markdown
# Update API documentation
# Update README.md
# Update deployment guides
```

---

## **🔄 ROLLBACK STRATEGY**

### **If Migration Fails:**
1. **Restore from backup**: `psql -d your-database < backup_before_migration.sql`
2. **Revert code changes**: `git checkout main`
3. **Restart services**: `npm run restart`
4. **Investigate issues**: Check logs and fix problems
5. **Retry migration**: After fixing issues

### **Rollback Commands:**
```bash
# Restore database
psql -d your-database < backup_before_migration.sql

# Revert code
git checkout main
git pull origin main

# Restart services
npm run restart
```

---

## **📊 MIGRATION TIMELINE**

| Phase | Duration | Dependencies | Risk Level |
|-------|----------|--------------|------------|
| **Phase 1: Preparation** | 2-4 hours | None | Low |
| **Phase 2: New Structure** | 1-2 hours | Phase 1 | Low |
| **Phase 3: Data Migration** | 2-3 hours | Phase 2 | Medium |
| **Phase 4: Code Updates** | 4-6 hours | Phase 3 | Medium |
| **Phase 5: Testing** | 2-3 hours | Phase 4 | Low |
| **Phase 6: Deployment** | 1-2 hours | Phase 5 | High |

**Total Duration: 12-20 hours**

---

## **✅ SUCCESS CRITERIA**

### **Data Integrity:**
- ✅ All users migrated to `unified_users`
- ✅ All stylists migrated to `stylist_profiles`
- ✅ All clients migrated to `client_profiles`
- ✅ No orphaned records
- ✅ All relationships intact

### **Functionality:**
- ✅ User authentication works
- ✅ Stylist profiles display correctly
- ✅ Client profiles display correctly
- ✅ Search functionality works
- ✅ Booking system works

### **Performance:**
- ✅ API response times < 200ms
- ✅ Database queries optimized
- ✅ No performance regressions

---

## **🎯 FINAL RECOMMENDATION**

**Proceed with the complete migration strategy** to achieve:

1. **Clean, unified data structure**
2. **100% Clerk integration**
3. **Scalable and maintainable system**
4. **Improved performance**
5. **Better developer experience**

**Ready to begin Phase 1?** 🚀
