-- =====================================================
-- MIGRATION: 005 - CREATE PORTFOLIO JUNCTION TABLE
-- =====================================================
-- Description: Create junction table for stylist portfolio images
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- Create stylist_profiles_files junction table
CREATE TABLE IF NOT EXISTS stylist_profiles_files (
  id SERIAL PRIMARY KEY,
  stylist_profiles_id INTEGER NOT NULL REFERENCES stylist_profiles(id) ON DELETE CASCADE,
  directus_files_id UUID NOT NULL REFERENCES directus_files(id) ON DELETE CASCADE,
  sort INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(stylist_profiles_id, directus_files_id)
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_files_stylist_id ON stylist_profiles_files(stylist_profiles_id);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_files_file_id ON stylist_profiles_files(directus_files_id);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_files_sort ON stylist_profiles_files(sort);

-- Add comments
COMMENT ON TABLE stylist_profiles_files IS 'Junction table linking stylist profiles to portfolio images';
COMMENT ON COLUMN stylist_profiles_files.stylist_profiles_id IS 'Reference to stylist_profiles table';
COMMENT ON COLUMN stylist_profiles_files.directus_files_id IS 'Reference to directus_files table';
COMMENT ON COLUMN stylist_profiles_files.sort IS 'Sort order for portfolio images';


