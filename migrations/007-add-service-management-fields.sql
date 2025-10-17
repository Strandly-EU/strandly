-- Add service management fields to services collection
-- This migration adds fields needed for the enhanced service management system

-- Add service_type field (template, custom, variation)
ALTER TABLE services ADD COLUMN service_type VARCHAR(50) DEFAULT 'custom';

-- Add service_category field
ALTER TABLE services ADD COLUMN service_category VARCHAR(100);

-- Add difficulty_level field
ALTER TABLE services ADD COLUMN difficulty_level VARCHAR(50);

-- Add tags field (JSON array)
ALTER TABLE services ADD COLUMN tags JSON;

-- Add is_customizable field
ALTER TABLE services ADD COLUMN is_customizable BOOLEAN DEFAULT true;

-- Add created_from_template field (references another service)
ALTER TABLE services ADD COLUMN created_from_template INTEGER REFERENCES services(id);

-- Add variation_type field (for service variations)
ALTER TABLE services ADD COLUMN variation_type VARCHAR(50);

-- Add customizations field (JSON array for variation customizations)
ALTER TABLE services ADD COLUMN customizations JSON;

-- Add notes field
ALTER TABLE services ADD COLUMN notes TEXT;

-- Add status field (active, inactive, archived)
ALTER TABLE services ADD COLUMN status VARCHAR(50) DEFAULT 'active';

-- Create indexes for better performance
CREATE INDEX idx_services_service_type ON services(service_type);
CREATE INDEX idx_services_category ON services(service_category);
CREATE INDEX idx_services_difficulty ON services(difficulty_level);
CREATE INDEX idx_services_status ON services(status);
CREATE INDEX idx_services_created_from_template ON services(created_from_template);

-- Add comments for documentation
COMMENT ON COLUMN services.service_type IS 'Type of service: template, custom, or variation';
COMMENT ON COLUMN services.service_category IS 'Category of the service (e.g., Braids, Twists, Locs)';
COMMENT ON COLUMN services.difficulty_level IS 'Difficulty level: Beginner, Intermediate, Advanced';
COMMENT ON COLUMN services.tags IS 'Array of tags for the service';
COMMENT ON COLUMN services.is_customizable IS 'Whether the service can be customized';
COMMENT ON COLUMN services.created_from_template IS 'ID of the template this service was created from';
COMMENT ON COLUMN services.variation_type IS 'Type of variation: price, duration, both, custom';
COMMENT ON COLUMN services.customizations IS 'Array of customizations for variations';
COMMENT ON COLUMN services.notes IS 'Additional notes for the service';
COMMENT ON COLUMN services.status IS 'Status of the service: active, inactive, archived';


