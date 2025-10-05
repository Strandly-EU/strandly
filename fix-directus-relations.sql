-- Fix for Directus unified_users collection error
-- The error "parentItem[parentRelationField].push is not a function" 
-- occurs when Directus tries to treat JSONB fields as array relations

-- 1. Ensure all JSONB fields have proper default values
ALTER TABLE unified_users 
ALTER COLUMN favorite_stylists SET DEFAULT '[]'::jsonb,
ALTER COLUMN appointment_history SET DEFAULT '[]'::jsonb,
ALTER COLUMN product_orders SET DEFAULT '[]'::jsonb,
ALTER COLUMN notification_preferences SET DEFAULT '{}'::jsonb,
ALTER COLUMN privacy_settings SET DEFAULT '{}'::jsonb,
ALTER COLUMN metadata SET DEFAULT '{}'::jsonb;

-- 2. Update any NULL values to proper defaults
UPDATE unified_users 
SET 
  favorite_stylists = COALESCE(favorite_stylists, '[]'::jsonb),
  appointment_history = COALESCE(appointment_history, '[]'::jsonb),
  product_orders = COALESCE(product_orders, '[]'::jsonb),
  notification_preferences = COALESCE(notification_preferences, '{}'::jsonb),
  privacy_settings = COALESCE(privacy_settings, '{}'::jsonb),
  metadata = COALESCE(metadata, '{}'::jsonb)
WHERE 
  favorite_stylists IS NULL 
  OR appointment_history IS NULL 
  OR product_orders IS NULL 
  OR notification_preferences IS NULL 
  OR privacy_settings IS NULL 
  OR metadata IS NULL;

-- 3. Add constraints to ensure JSONB fields are never NULL
ALTER TABLE unified_users 
ALTER COLUMN favorite_stylists SET NOT NULL,
ALTER COLUMN appointment_history SET NOT NULL,
ALTER COLUMN product_orders SET NOT NULL,
ALTER COLUMN notification_preferences SET NOT NULL,
ALTER COLUMN privacy_settings SET NOT NULL,
ALTER COLUMN metadata SET NOT NULL;

-- 4. Create indexes for better performance on JSONB fields
CREATE INDEX IF NOT EXISTS idx_unified_users_favorite_stylists 
ON unified_users USING GIN (favorite_stylists);

CREATE INDEX IF NOT EXISTS idx_unified_users_appointment_history 
ON unified_users USING GIN (appointment_history);

CREATE INDEX IF NOT EXISTS idx_unified_users_product_orders 
ON unified_users USING GIN (product_orders);

CREATE INDEX IF NOT EXISTS idx_unified_users_notification_preferences 
ON unified_users USING GIN (notification_preferences);

CREATE INDEX IF NOT EXISTS idx_unified_users_privacy_settings 
ON unified_users USING GIN (privacy_settings);

CREATE INDEX IF NOT EXISTS idx_unified_users_metadata 
ON unified_users USING GIN (metadata);

