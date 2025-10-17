-- =====================================================
-- MIGRATION: 003 - ADD COVER IMAGE FIELD
-- =====================================================
-- Description: Add cover_image field to stylist_profiles table
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- Add cover_image field to stylist_profiles table
ALTER TABLE stylist_profiles 
ADD COLUMN IF NOT EXISTS cover_image UUID REFERENCES directus_files(id) ON DELETE SET NULL;

-- Add index for cover_image field
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_cover_image ON stylist_profiles(cover_image);

-- Add comment to the field
COMMENT ON COLUMN stylist_profiles.cover_image IS 'Profile cover image reference to directus_files table';


