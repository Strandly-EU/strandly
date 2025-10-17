s-- =====================================================
-- MIGRATION: 004 - ADD MISSING STYLIST FIELDS
-- =====================================================
-- Description: Add missing fields to stylist_profiles table
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- Add missing fields to stylist_profiles table
ALTER TABLE stylist_profiles 
ADD COLUMN IF NOT EXISTS first_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS last_name VARCHAR(100),
ADD COLUMN IF NOT EXISTS phone_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS social_instagram VARCHAR(255),
ADD COLUMN IF NOT EXISTS social_website VARCHAR(255),
ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'individual',
ADD COLUMN IF NOT EXISTS business_license VARCHAR(255),
ADD COLUMN IF NOT EXISTS specialities TEXT[],
ADD COLUMN IF NOT EXISTS badges TEXT[],
ADD COLUMN IF NOT EXISTS ratings DECIMAL(3, 2) DEFAULT 5.0,
ADD COLUMN IF NOT EXISTS total_reviews INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_bookings INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_revenue DECIMAL(10, 2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'published',
ADD COLUMN IF NOT EXISTS price_range VARCHAR(10),
ADD COLUMN IF NOT EXISTS response_time VARCHAR(20),
ADD COLUMN IF NOT EXISTS languages TEXT[],
ADD COLUMN IF NOT EXISTS certifications TEXT[],
ADD COLUMN IF NOT EXISTS last_active TIMESTAMP,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add indexes for commonly queried fields
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_first_name ON stylist_profiles(first_name);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_last_name ON stylist_profiles(last_name);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_phone_number ON stylist_profiles(phone_number);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_is_online ON stylist_profiles(is_online);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_status ON stylist_profiles(status);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_ratings ON stylist_profiles(ratings);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_specialities ON stylist_profiles USING GIN(specialities);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_languages ON stylist_profiles USING GIN(languages);

-- Add comments to the fields
COMMENT ON COLUMN stylist_profiles.first_name IS 'Stylist first name';
COMMENT ON COLUMN stylist_profiles.last_name IS 'Stylist last name';
COMMENT ON COLUMN stylist_profiles.phone_number IS 'Stylist phone number';
COMMENT ON COLUMN stylist_profiles.bio IS 'Stylist biography';
COMMENT ON COLUMN stylist_profiles.social_instagram IS 'Instagram handle';
COMMENT ON COLUMN stylist_profiles.social_website IS 'Website URL';
COMMENT ON COLUMN stylist_profiles.social_links IS 'Social media links';
COMMENT ON COLUMN stylist_profiles.account_type IS 'Account type: individual or business';
COMMENT ON COLUMN stylist_profiles.business_license IS 'Business license number';
COMMENT ON COLUMN stylist_profiles.specialities IS 'Hair styling specialities';
COMMENT ON COLUMN stylist_profiles.badges IS 'Achievement badges';
COMMENT ON COLUMN stylist_profiles.ratings IS 'Average rating';
COMMENT ON COLUMN stylist_profiles.total_reviews IS 'Total number of reviews';
COMMENT ON COLUMN stylist_profiles.total_bookings IS 'Total number of bookings';
COMMENT ON COLUMN stylist_profiles.total_revenue IS 'Total revenue earned';
COMMENT ON COLUMN stylist_profiles.is_featured IS 'Whether stylist is featured';
COMMENT ON COLUMN stylist_profiles.is_verified IS 'Whether stylist is verified';
COMMENT ON COLUMN stylist_profiles.is_online IS 'Whether stylist is currently online';
COMMENT ON COLUMN stylist_profiles.status IS 'Profile status: draft, published, archived';
COMMENT ON COLUMN stylist_profiles.price_range IS 'Price range indicator';
COMMENT ON COLUMN stylist_profiles.response_time IS 'Average response time';
COMMENT ON COLUMN stylist_profiles.languages IS 'Languages spoken';
COMMENT ON COLUMN stylist_profiles.certifications IS 'Professional certifications';
COMMENT ON COLUMN stylist_profiles.last_active IS 'Last active timestamp';
