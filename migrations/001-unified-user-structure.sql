-- =====================================================
-- MIGRATION: 001 - UNIFIED USER STRUCTURE
-- =====================================================
-- Description: Create unified user structure to replace fragmented user tables
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- STEP 1: CREATE NEW UNIFIED TABLES
-- =====================================================

-- Create unified_users table (single source of truth)
CREATE TABLE IF NOT EXISTS unified_users (
  id VARCHAR(255) PRIMARY KEY,                    -- Clerk user ID as primary key
  email VARCHAR(255) NOT NULL UNIQUE,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  phone_number VARCHAR(20),
  avatar UUID,
  user_type VARCHAR(20) NOT NULL,         -- 'stylist' | 'client'
  status VARCHAR(20) DEFAULT 'active',    -- 'active' | 'inactive' | 'suspended'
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
  metadata JSONB                          -- Flexible data storage
);

-- Create stylist_profiles table (stylist business data)
CREATE TABLE IF NOT EXISTS stylist_profiles (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL REFERENCES unified_users(id) ON DELETE CASCADE,
  business_name VARCHAR(255),
  business_address VARCHAR(255),
  business_phone VARCHAR(20),
  business_email VARCHAR(255),
  years_experience INTEGER,
  specialties TEXT[],
  is_featured BOOLEAN DEFAULT FALSE,
  ratings DECIMAL(3, 2) DEFAULT 5.0,
  total_reviews INTEGER DEFAULT 0,
  availability JSONB,
  social_links JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create client_profiles table (client data)
CREATE TABLE IF NOT EXISTS client_profiles (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL REFERENCES unified_users(id) ON DELETE CASCADE,
  preferences JSONB,
  booking_history JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- STEP 2: CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Unified users indexes
CREATE INDEX IF NOT EXISTS idx_unified_users_email ON unified_users(email);
CREATE INDEX IF NOT EXISTS idx_unified_users_user_type ON unified_users(user_type);
CREATE INDEX IF NOT EXISTS idx_unified_users_status ON unified_users(status);
CREATE INDEX IF NOT EXISTS idx_unified_users_created_at ON unified_users(created_at);
CREATE INDEX IF NOT EXISTS idx_unified_users_location ON unified_users(location_city, location_country);

-- Stylist profiles indexes
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_user_id ON stylist_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_business_name ON stylist_profiles(business_name);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_is_featured ON stylist_profiles(is_featured);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_ratings ON stylist_profiles(ratings);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_specialties ON stylist_profiles USING GIN(specialties);

-- Client profiles indexes
CREATE INDEX IF NOT EXISTS idx_client_profiles_user_id ON client_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_client_profiles_created_at ON client_profiles(created_at);

-- =====================================================
-- STEP 3: CREATE CONSTRAINTS FOR DATA INTEGRITY
-- =====================================================

-- User type constraint
ALTER TABLE unified_users ADD CONSTRAINT check_user_type 
  CHECK (user_type IN ('stylist', 'client'));

-- Status constraint
ALTER TABLE unified_users ADD CONSTRAINT check_status 
  CHECK (status IN ('active', 'inactive', 'suspended'));

-- Ratings constraint
ALTER TABLE stylist_profiles ADD CONSTRAINT check_ratings 
  CHECK (ratings >= 0 AND ratings <= 5);

-- Years experience constraint
ALTER TABLE stylist_profiles ADD CONSTRAINT check_years_experience 
  CHECK (years_experience >= 0 AND years_experience <= 50);

-- =====================================================
-- STEP 4: CREATE TRIGGERS FOR AUTOMATIC UPDATES
-- =====================================================

-- Update updated_at timestamp for unified_users
CREATE OR REPLACE FUNCTION update_unified_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_unified_users_updated_at
  BEFORE UPDATE ON unified_users
  FOR EACH ROW
  EXECUTE FUNCTION update_unified_users_updated_at();

-- Update updated_at timestamp for stylist_profiles
CREATE OR REPLACE FUNCTION update_stylist_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_stylist_profiles_updated_at
  BEFORE UPDATE ON stylist_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_stylist_profiles_updated_at();

-- Update updated_at timestamp for client_profiles
CREATE OR REPLACE FUNCTION update_client_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_client_profiles_updated_at
  BEFORE UPDATE ON client_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_client_profiles_updated_at();

-- =====================================================
-- STEP 5: CREATE VIEWS FOR COMMON QUERIES
-- =====================================================

-- View for stylists with user data
CREATE OR REPLACE VIEW stylists_with_users AS
SELECT 
  sp.id as stylist_id,
  sp.user_id,
  u.email,
  u.first_name,
  u.last_name,
  u.phone_number,
  u.avatar,
  u.bio,
  u.location_address,
  u.location_city,
  u.location_country,
  u.location_latitude,
  u.location_longitude,
  sp.business_name,
  sp.business_address,
  sp.business_phone,
  sp.business_email,
  sp.years_experience,
  sp.specialties,
  sp.is_featured,
  sp.ratings,
  sp.total_reviews,
  sp.availability,
  sp.social_links,
  sp.created_at,
  sp.updated_at
FROM stylist_profiles sp
JOIN unified_users u ON sp.user_id = u.id
WHERE u.user_type = 'stylist' AND u.status = 'active';

-- View for clients with user data
CREATE OR REPLACE VIEW clients_with_users AS
SELECT 
  cp.id as client_id,
  cp.user_id,
  u.email,
  u.first_name,
  u.last_name,
  u.phone_number,
  u.avatar,
  u.bio,
  u.location_address,
  u.location_city,
  u.location_country,
  cp.preferences,
  cp.booking_history,
  cp.created_at,
  cp.updated_at
FROM client_profiles cp
JOIN unified_users u ON cp.user_id = u.id
WHERE u.user_type = 'client' AND u.status = 'active';

-- =====================================================
-- STEP 6: INSERT SAMPLE DATA (FOR TESTING)
-- =====================================================

-- Insert sample unified users
INSERT INTO unified_users (id, email, first_name, last_name, user_type, status, is_verified) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'stylist1@example.com', 'Amina', 'Diallo', 'stylist', 'active', true),
('550e8400-e29b-41d4-a716-446655440002', 'stylist2@example.com', 'Keisha', 'Johnson', 'stylist', 'active', true),
('550e8400-e29b-41d4-a716-446655440003', 'client1@example.com', 'Fatou', 'Traoré', 'client', 'active', true),
('550e8400-e29b-41d4-a716-446655440004', 'client2@example.com', 'Marie', 'Dubois', 'client', 'active', true)
ON CONFLICT (id) DO NOTHING;

-- Insert sample stylist profiles
INSERT INTO stylist_profiles (user_id, business_name, business_address, years_experience, specialties, is_featured, ratings) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'Amina Hair Studio', 'Paris, France', 10, ARRAY['Braids', 'Natural Hair'], true, 4.8),
('550e8400-e29b-41d4-a716-446655440002', 'Keisha Hair Design', 'London, UK', 8, ARRAY['Color', 'Cuts'], false, 4.5)
ON CONFLICT (user_id) DO NOTHING;

-- Insert sample client profiles
INSERT INTO client_profiles (user_id, preferences, booking_history) VALUES
('550e8400-e29b-41d4-a716-446655440003', '{"preferred_stylists": [], "hair_type": "4c"}', '{"total_bookings": 0}'),
('550e8400-e29b-41d4-a716-446655440004', '{"preferred_stylists": [], "hair_type": "3c"}', '{"total_bookings": 0}')
ON CONFLICT (user_id) DO NOTHING;

-- =====================================================
-- STEP 7: CREATE FUNCTIONS FOR COMMON OPERATIONS
-- =====================================================

-- Function to get user with profile data
CREATE OR REPLACE FUNCTION get_user_with_profile(user_uuid UUID)
RETURNS TABLE (
  user_id UUID,
  email VARCHAR,
  first_name VARCHAR,
  last_name VARCHAR,
  user_type VARCHAR,
  status VARCHAR,
  business_name VARCHAR,
  ratings DECIMAL,
  total_reviews INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    u.first_name,
    u.last_name,
    u.user_type,
    u.status,
    sp.business_name,
    sp.ratings,
    sp.total_reviews
  FROM unified_users u
  LEFT JOIN stylist_profiles sp ON u.id = sp.user_id
  WHERE u.id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to search stylists
CREATE OR REPLACE FUNCTION search_stylists(
  search_query TEXT DEFAULT '',
  city_filter TEXT DEFAULT '',
  specialty_filter TEXT DEFAULT ''
)
RETURNS TABLE (
  stylist_id INTEGER,
  user_id UUID,
  business_name VARCHAR,
  first_name VARCHAR,
  last_name VARCHAR,
  ratings DECIMAL,
  specialties TEXT[],
  location_city VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sp.id,
    sp.user_id,
    sp.business_name,
    u.first_name,
    u.last_name,
    sp.ratings,
    sp.specialties,
    u.location_city
  FROM stylist_profiles sp
  JOIN unified_users u ON sp.user_id = u.id
  WHERE u.user_type = 'stylist' 
    AND u.status = 'active'
    AND (search_query = '' OR sp.business_name ILIKE '%' || search_query || '%')
    AND (city_filter = '' OR u.location_city ILIKE '%' || city_filter || '%')
    AND (specialty_filter = '' OR sp.specialties @> ARRAY[specialty_filter]);
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Log migration completion
INSERT INTO directus_migrations (name, timestamp) VALUES 
('001-unified-user-structure', NOW())
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Verify tables were created
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('unified_users', 'stylist_profiles', 'client_profiles')
ORDER BY table_name;

-- Verify indexes were created
SELECT 
  indexname,
  tablename,
  indexdef
FROM pg_indexes 
WHERE tablename IN ('unified_users', 'stylist_profiles', 'client_profiles')
ORDER BY tablename, indexname;

-- Verify constraints were created
SELECT 
  conname,
  contype,
  pg_get_constraintdef(oid)
FROM pg_constraint 
WHERE conrelid IN (
  SELECT oid FROM pg_class 
  WHERE relname IN ('unified_users', 'stylist_profiles', 'client_profiles')
)
ORDER BY conname;

-- Verify sample data was inserted
SELECT 
  'unified_users' as table_name,
  COUNT(*) as record_count
FROM unified_users
UNION ALL
SELECT 
  'stylist_profiles' as table_name,
  COUNT(*) as record_count
FROM stylist_profiles
UNION ALL
SELECT 
  'client_profiles' as table_name,
  COUNT(*) as record_count
FROM client_profiles;
