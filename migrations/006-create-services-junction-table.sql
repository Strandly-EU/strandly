-- =====================================================
-- MIGRATION: 006 - CREATE SERVICES JUNCTION TABLE
-- =====================================================
-- Description: Create junction table for stylist services
-- Author: Strandly Development Team
-- Date: 2025-01-03
-- Version: 1.0.0
-- =====================================================

-- Create stylist_profiles_services junction table
CREATE TABLE IF NOT EXISTS stylist_profiles_services (
  id SERIAL PRIMARY KEY,
  stylist_profiles_id INTEGER NOT NULL REFERENCES stylist_profiles(id) ON DELETE CASCADE,
  services_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(stylist_profiles_id, services_id)
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_services_stylist_id ON stylist_profiles_services(stylist_profiles_id);
CREATE INDEX IF NOT EXISTS idx_stylist_profiles_services_service_id ON stylist_profiles_services(services_id);

-- Add comments
COMMENT ON TABLE stylist_profiles_services IS 'Junction table linking stylist profiles to services';
COMMENT ON COLUMN stylist_profiles_services.stylist_profiles_id IS 'Reference to stylist_profiles table';
COMMENT ON COLUMN stylist_profiles_services.services_id IS 'Reference to services table';


