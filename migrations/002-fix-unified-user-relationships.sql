-- =====================================================
-- MIGRATION: 002 - FIX UNIFIED USER RELATIONSHIPS
-- =====================================================
-- Description: Fix ID strategy and foreign key relationships
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- STEP 1: ENSURE UNIFIED_USERS TABLE EXISTS
-- =====================================================

-- Create unified_users table if it doesn't exist
CREATE TABLE IF NOT EXISTS unified_users (
  id UUID PRIMARY KEY,                    -- Clerk user ID as primary key
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone_number VARCHAR(20),
  avatar UUID,
  user_type VARCHAR(20) NOT NULL,         -- 'stylist' | 'client'
  status VARCHAR(20) DEFAULT 'active',    -- 'active' | 'inactive' | 'suspended' | 'pending_sync'
  bio TEXT,
  location_address VARCHAR(255),
  location_city VARCHAR(100),
  location_country VARCHAR(100),
  location_latitude DECIMAL(10, 8),
  location_longitude DECIMAL(11, 8),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP,
  is_verified BOOLEAN DEFAULT FALSE,
  gender VARCHAR(20),
  profile_picture_url VARCHAR(500),
  favorite_stylists JSONB DEFAULT '[]',
  appointment_history JSONB DEFAULT '[]',
  product_orders JSONB DEFAULT '[]',
  notification_preferences JSONB DEFAULT '{"email": true, "sms": false, "push": true}',
  language_preference VARCHAR(10) DEFAULT 'en',
  privacy_settings JSONB DEFAULT '{"profile_visibility": "public", "data_sharing": "limited"}',
  metadata JSONB
);

-- =====================================================
-- STEP 2: FIX STYLIST_PROFILES TABLE
-- =====================================================

-- Ensure stylist_profiles has correct structure
CREATE TABLE IF NOT EXISTS stylist_profiles (
  id SERIAL PRIMARY KEY,
  unified_user_id UUID NOT NULL REFERENCES unified_users(id) ON DELETE CASCADE,
  business_name VARCHAR(255),
  stylist_name VARCHAR(255),
  business_address VARCHAR(255),
  business_phone VARCHAR(20),
  business_email VARCHAR(255),
  years_experience INTEGER DEFAULT 0,
  experience_description TEXT,
  achievements JSONB DEFAULT '[]',
  total_bookings INTEGER DEFAULT 0,
  is_top_rated BOOLEAN DEFAULT FALSE,
  is_featured BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  status VARCHAR(20) DEFAULT 'pending',
  ratings DECIMAL(3, 2) DEFAULT 5.0,
  badges JSONB DEFAULT '[]',
  bio TEXT,
  head_line VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- STEP 3: FIX CLIENT_PROFILES TABLE
-- =====================================================

-- Ensure client_profiles has correct structure
CREATE TABLE IF NOT EXISTS client_profiles (
  id SERIAL PRIMARY KEY,
  unified_user_id UUID NOT NULL REFERENCES unified_users(id) ON DELETE CASCADE,
  preferences JSONB DEFAULT '{}',
  booking_history JSONB DEFAULT '[]',
  favorite_stylists JSONB DEFAULT '[]',
  notification_settings JSONB DEFAULT '{"email": true, "sms": false, "push": true}',
  status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- STEP 4: MIGRATE EXISTING DATA
-- =====================================================

-- Migrate existing directus_users to unified_users
INSERT INTO unified_users (
  id, email, first_name, last_name, user_type, status, 
  created_at, updated_at, is_verified
)
SELECT 
  COALESCE(clerk_user_id::UUID, gen_random_uuid()) as id,
  email,
  first_name,
  last_name,
  COALESCE(user_type, 'client') as user_type,
  'active' as status,
  COALESCE(date_created, NOW()) as created_at,
  NOW() as updated_at,
  COALESCE(verified, false) as is_verified
FROM directus_users
WHERE NOT EXISTS (
  SELECT 1 FROM unified_users WHERE unified_users.id = COALESCE(directus_users.clerk_user_id::UUID, gen_random_uuid())
)
ON CONFLICT (id) DO NOTHING;

-- Migrate existing stylists to stylist_profiles
INSERT INTO stylist_profiles (
  unified_user_id, business_name, stylist_name, business_address, 
  business_phone, business_email, ratings, status, created_at, updated_at
)
SELECT 
  u.id as unified_user_id,
  COALESCE(s.business_name, CONCAT(s.first_name, ' ', s.last_name, ' Studio')) as business_name,
  CONCAT(s.first_name, ' ', s.last_name) as stylist_name,
  COALESCE(s.business_address, '') as business_address,
  COALESCE(s.business_phone, '') as business_phone,
  COALESCE(s.business_email, '') as business_email,
  COALESCE(s.ratings, 5.0) as ratings,
  'active' as status,
  COALESCE(s.created_at, NOW()) as created_at,
  NOW() as updated_at
FROM stylists s
JOIN unified_users u ON u.id = s.profile
WHERE NOT EXISTS (
  SELECT 1 FROM stylist_profiles sp WHERE sp.unified_user_id = u.id
)
ON CONFLICT (unified_user_id) DO NOTHING;

-- =====================================================
-- STEP 5: CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_unified_users_email ON unified_users(email);
CREATE INDEX IF NOT EXISTS idx_unified_users_user_type ON unified_users(user_type);
CREATE INDEX IF NOT EXISTS idx_unified_users_status ON unified_users(status);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_unified_user_id ON stylist_profiles(unified_user_id);
CREATE INDEX IF NOT EXISTS idx_client_profiles_unified_user_id ON client_profiles(unified_user_id);

-- =====================================================
-- STEP 6: CLEAN UP OLD TABLES (OPTIONAL)
-- =====================================================

-- Uncomment these lines to remove old tables after migration is complete
-- DROP TABLE IF EXISTS profiles CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;
-- ALTER TABLE stylists DROP COLUMN IF EXISTS profile;
-- ALTER TABLE stylists DROP COLUMN IF EXISTS user_id;
-- ALTER TABLE stylists DROP COLUMN IF EXISTS clerk_user_id;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
