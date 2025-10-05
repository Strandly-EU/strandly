-- =====================================================
-- MIGRATION: 002 - DATA MIGRATION
-- =====================================================
-- Description: Migrate data from old fragmented tables to new unified structure
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- =====================================================
-- STEP 1: MIGRATE DIRECTUS_USERS TO UNIFIED_USERS
-- =====================================================

-- Migrate directus_users data to unified_users
INSERT INTO unified_users (
  id, email, first_name, last_name, phone_number, avatar,
  user_type, status, bio, location_address, location_city, 
  location_country, location_latitude, location_longitude,
  created_at, updated_at, last_login, is_verified, metadata
)
SELECT 
  id, 
  email, 
  first_name, 
  last_name, 
  phone_number, 
  avatar,
  COALESCE(user_type, 'client') as user_type,
  COALESCE(status, 'active') as status,
  bio, 
  location as location_address, 
  NULL as location_city,
  NULL as location_country, 
  NULL as location_latitude, 
  NULL as location_longitude,
  COALESCE(last_access, NOW()) as created_at,
  COALESCE(last_access, NOW()) as updated_at,
  last_access as last_login,
  COALESCE(is_verified, false) as is_verified,
  jsonb_build_object(
    'clerk_user_id', clerk_user_id,
    'role', role,
    'tags', tags,
    'auth_data', auth_data,
    'migrated_from', 'directus_users'
  ) as metadata
FROM directus_users
WHERE id IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  phone_number = EXCLUDED.phone_number,
  avatar = EXCLUDED.avatar,
  user_type = EXCLUDED.user_type,
  status = EXCLUDED.status,
  bio = EXCLUDED.bio,
  location_address = EXCLUDED.location_address,
  updated_at = NOW(),
  last_login = EXCLUDED.last_login,
  is_verified = EXCLUDED.is_verified,
  metadata = EXCLUDED.metadata;

-- =====================================================
-- STEP 2: MIGRATE STYLISTS TO STYLIST_PROFILES
-- =====================================================

-- Migrate stylists data to stylist_profiles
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
  COALESCE(s.date_created, NOW()) as created_at,
  COALESCE(s.date_updated, NOW()) as updated_at
FROM stylists s
WHERE s.profile IS NOT NULL
ON CONFLICT (user_id) DO UPDATE SET
  business_name = EXCLUDED.business_name,
  business_address = EXCLUDED.business_address,
  business_phone = EXCLUDED.business_phone,
  business_email = EXCLUDED.business_email,
  specialties = EXCLUDED.specialties,
  is_featured = EXCLUDED.is_featured,
  ratings = EXCLUDED.ratings,
  availability = EXCLUDED.availability,
  social_links = EXCLUDED.social_links,
  updated_at = NOW();

-- =====================================================
-- STEP 3: MIGRATE PROFILES TO CLIENT_PROFILES
-- =====================================================

-- Migrate profiles data to client_profiles for clients
INSERT INTO client_profiles (
  user_id, preferences, booking_history, created_at, updated_at
)
SELECT 
  p.user_id::uuid as user_id,
  jsonb_build_object(
    'phone_number', p.phone_number,
    'profile_picture', p.profile_picture,
    'bio', p.bio,
    'migrated_from', 'profiles'
  ) as preferences,
  jsonb_build_object(
    'total_bookings', 0,
    'migrated_from', 'profiles'
  ) as booking_history,
  COALESCE(p.date_created, NOW()) as created_at,
  COALESCE(p.date_updated, NOW()) as updated_at
FROM profiles p
WHERE p.user_id IS NOT NULL
  AND p.user_id::uuid IN (
    SELECT id FROM unified_users WHERE user_type = 'client'
  )
ON CONFLICT (user_id) DO UPDATE SET
  preferences = EXCLUDED.preferences,
  booking_history = EXCLUDED.booking_history,
  updated_at = NOW();

-- =====================================================
-- STEP 4: UPDATE USER TYPES BASED ON STYLIST DATA
-- =====================================================

-- Update user_type to 'stylist' for users who have stylist profiles
UPDATE unified_users 
SET user_type = 'stylist',
    updated_at = NOW()
WHERE id IN (
  SELECT user_id FROM stylist_profiles
);

-- =====================================================
-- STEP 5: CLEAN UP INVALID DATA
-- =====================================================

-- Remove stylist profiles without valid user references
DELETE FROM stylist_profiles 
WHERE user_id NOT IN (
  SELECT id FROM unified_users
);

-- Remove client profiles without valid user references
DELETE FROM client_profiles 
WHERE user_id NOT IN (
  SELECT id FROM unified_users
);

-- =====================================================
-- STEP 6: CREATE MISSING CLIENT PROFILES
-- =====================================================

-- Create client profiles for users who don't have them
INSERT INTO client_profiles (user_id, preferences, booking_history)
SELECT 
  u.id,
  jsonb_build_object(
    'migrated_from', 'unified_users',
    'created_during_migration', true
  ) as preferences,
  jsonb_build_object(
    'total_bookings', 0,
    'migrated_from', 'unified_users'
  ) as booking_history
FROM unified_users u
WHERE u.user_type = 'client'
  AND u.id NOT IN (
    SELECT user_id FROM client_profiles
  );

-- =====================================================
-- STEP 7: VALIDATE MIGRATION SUCCESS
-- =====================================================

-- Check migration results
SELECT 
  'unified_users' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_type = 'stylist' THEN 1 END) as stylists,
  COUNT(CASE WHEN user_type = 'client' THEN 1 END) as clients,
  COUNT(CASE WHEN metadata->>'migrated_from' = 'directus_users' THEN 1 END) as migrated_from_directus
FROM unified_users
UNION ALL
SELECT 
  'stylist_profiles' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN business_name IS NOT NULL THEN 1 END) as with_business_name,
  COUNT(CASE WHEN ratings > 0 THEN 1 END) as with_ratings
FROM stylist_profiles
UNION ALL
SELECT 
  'client_profiles' as table_name,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN preferences IS NOT NULL THEN 1 END) as with_preferences,
  COUNT(CASE WHEN booking_history IS NOT NULL THEN 1 END) as with_booking_history
FROM client_profiles;

-- =====================================================
-- STEP 8: CREATE MIGRATION AUDIT LOG
-- =====================================================

-- Create audit log table if it doesn't exist
CREATE TABLE IF NOT EXISTS migration_audit_log (
  id SERIAL PRIMARY KEY,
  migration_name VARCHAR(255) NOT NULL,
  step_name VARCHAR(255) NOT NULL,
  records_affected INTEGER,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  executed_at TIMESTAMP DEFAULT NOW()
);

-- Log migration steps
INSERT INTO migration_audit_log (migration_name, step_name, records_affected, success) VALUES
('002-data-migration', 'migrate-directus-users', 
 (SELECT COUNT(*) FROM unified_users WHERE metadata->>'migrated_from' = 'directus_users'), 
 true),
('002-data-migration', 'migrate-stylists', 
 (SELECT COUNT(*) FROM stylist_profiles), 
 true),
('002-data-migration', 'migrate-clients', 
 (SELECT COUNT(*) FROM client_profiles), 
 true);

-- =====================================================
-- STEP 9: VERIFY DATA INTEGRITY
-- =====================================================

-- Check for orphaned records
SELECT 
  'orphaned_stylist_profiles' as issue,
  COUNT(*) as count
FROM stylist_profiles sp
LEFT JOIN unified_users u ON sp.user_id = u.id
WHERE u.id IS NULL
UNION ALL
SELECT 
  'orphaned_client_profiles' as issue,
  COUNT(*) as count
FROM client_profiles cp
LEFT JOIN unified_users u ON cp.user_id = u.id
WHERE u.id IS NULL
UNION ALL
SELECT 
  'missing_stylist_profiles' as issue,
  COUNT(*) as count
FROM unified_users u
LEFT JOIN stylist_profiles sp ON u.id = sp.user_id
WHERE u.user_type = 'stylist' AND sp.user_id IS NULL
UNION ALL
SELECT 
  'missing_client_profiles' as issue,
  COUNT(*) as count
FROM unified_users u
LEFT JOIN client_profiles cp ON u.id = cp.user_id
WHERE u.user_type = 'client' AND cp.user_id IS NULL;

-- =====================================================
-- STEP 10: PERFORMANCE OPTIMIZATION
-- =====================================================

-- Update table statistics
ANALYZE unified_users;
ANALYZE stylist_profiles;
ANALYZE client_profiles;

-- Update sequence values
SELECT setval('stylist_profiles_id_seq', (SELECT MAX(id) FROM stylist_profiles));
SELECT setval('client_profiles_id_seq', (SELECT MAX(id) FROM client_profiles));

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Log migration completion
INSERT INTO directus_migrations (name, timestamp) VALUES 
('002-data-migration', NOW())
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- FINAL VERIFICATION
-- =====================================================

-- Final data summary
SELECT 
  'MIGRATION SUMMARY' as summary,
  (SELECT COUNT(*) FROM unified_users) as total_users,
  (SELECT COUNT(*) FROM stylist_profiles) as total_stylists,
  (SELECT COUNT(*) FROM client_profiles) as total_clients,
  (SELECT COUNT(*) FROM unified_users WHERE user_type = 'stylist') as stylist_users,
  (SELECT COUNT(*) FROM unified_users WHERE user_type = 'client') as client_users;
