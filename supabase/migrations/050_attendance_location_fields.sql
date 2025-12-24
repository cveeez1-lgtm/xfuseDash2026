-- Migration: Add location fields to attendance table
-- Run this in Supabase SQL Editor

-- Add check-in location fields
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_latitude DECIMAL(10, 8);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_longitude DECIMAL(11, 8);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_address TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_in_accuracy DECIMAL(10, 2);

-- Add check-out location fields
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_latitude DECIMAL(10, 8);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_longitude DECIMAL(11, 8);
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_address TEXT;
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS check_out_accuracy DECIMAL(10, 2);

-- Add comments
COMMENT ON COLUMN attendance.check_in_latitude IS 'GPS latitude coordinate at check-in';
COMMENT ON COLUMN attendance.check_in_longitude IS 'GPS longitude coordinate at check-in';
COMMENT ON COLUMN attendance.check_in_address IS 'Reverse geocoded address at check-in';
COMMENT ON COLUMN attendance.check_in_accuracy IS 'GPS accuracy in meters at check-in';
COMMENT ON COLUMN attendance.check_out_latitude IS 'GPS latitude coordinate at check-out';
COMMENT ON COLUMN attendance.check_out_longitude IS 'GPS longitude coordinate at check-out';
COMMENT ON COLUMN attendance.check_out_address IS 'Reverse geocoded address at check-out';
COMMENT ON COLUMN attendance.check_out_accuracy IS 'GPS accuracy in meters at check-out';

-- Create index for location-based queries (optional, for performance)
CREATE INDEX IF NOT EXISTS idx_attendance_check_in_location 
ON attendance (check_in_latitude, check_in_longitude) 
WHERE check_in_latitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_attendance_check_out_location 
ON attendance (check_out_latitude, check_out_longitude) 
WHERE check_out_latitude IS NOT NULL;
