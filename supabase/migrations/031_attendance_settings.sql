-- =====================================================
-- Attendance Settings System
-- =====================================================
-- This migration creates a table to store configurable
-- attendance settings like check-in/check-out times
-- =====================================================

-- Create attendance_settings table
CREATE TABLE IF NOT EXISTS attendance_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID DEFAULT gen_random_uuid(), -- For future multi-tenant support

  -- Check-in window settings
  check_in_start_time TIME NOT NULL DEFAULT '08:00:00',
  check_in_end_time TIME NOT NULL DEFAULT '09:00:00',

  -- Work shift settings
  shift_start_time TIME NOT NULL DEFAULT '09:00:00',
  shift_end_time TIME NOT NULL DEFAULT '17:00:00',

  -- Late threshold (in minutes)
  late_threshold_minutes INTEGER NOT NULL DEFAULT 15,

  -- Early checkout threshold (in minutes)
  early_checkout_threshold_minutes INTEGER NOT NULL DEFAULT 30,

  -- Overtime settings
  overtime_start_minutes INTEGER NOT NULL DEFAULT 30, -- Overtime starts after 30 min past shift end

  -- Work days (JSON array of day numbers: 0=Sunday, 1=Monday, etc.)
  work_days JSONB NOT NULL DEFAULT '[0, 1, 2, 3, 4, 6]'::jsonb, -- All days except Friday (5)

  -- Auto checkout settings
  auto_checkout_enabled BOOLEAN NOT NULL DEFAULT true,
  auto_checkout_time TIME NOT NULL DEFAULT '23:59:00',

  -- Updated tracking
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default settings (only one row should exist)
INSERT INTO attendance_settings (
  check_in_start_time,
  check_in_end_time,
  shift_start_time,
  shift_end_time,
  late_threshold_minutes,
  early_checkout_threshold_minutes,
  overtime_start_minutes,
  work_days,
  auto_checkout_enabled,
  auto_checkout_time
) VALUES (
  '08:00:00',
  '09:00:00',
  '09:00:00',
  '17:00:00',
  15,
  30,
  30,
  '[0, 1, 2, 3, 4, 6]'::jsonb,
  true,
  '23:59:00'
) ON CONFLICT DO NOTHING;

-- Add comment to table
COMMENT ON TABLE attendance_settings IS 'Stores configurable attendance system settings';

-- Add comments to columns
COMMENT ON COLUMN attendance_settings.check_in_start_time IS 'Earliest time employees can check in (e.g., 08:00)';
COMMENT ON COLUMN attendance_settings.check_in_end_time IS 'Latest time employees can check in without being late (e.g., 09:00)';
COMMENT ON COLUMN attendance_settings.shift_start_time IS 'Official shift start time (e.g., 09:00)';
COMMENT ON COLUMN attendance_settings.shift_end_time IS 'Official shift end time (e.g., 17:00)';
COMMENT ON COLUMN attendance_settings.work_days IS 'Array of work days (0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat)';

-- Create index
CREATE INDEX IF NOT EXISTS idx_attendance_settings_org ON attendance_settings(organization_id);

-- =====================================================
-- RLS Policies
-- =====================================================

-- Enable RLS
ALTER TABLE attendance_settings ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can view settings
CREATE POLICY "Everyone can view attendance settings"
ON attendance_settings FOR SELECT TO authenticated
USING (true);

-- Policy: Only admins can update settings
CREATE POLICY "Admins can update attendance settings"
ON attendance_settings FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- Policy: Only admins can insert settings
CREATE POLICY "Admins can insert attendance settings"
ON attendance_settings FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- Policy: Only admins can delete settings
CREATE POLICY "Admins can delete attendance settings"
ON attendance_settings FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- =====================================================
-- Function to get current settings
-- =====================================================

CREATE OR REPLACE FUNCTION get_attendance_settings()
RETURNS TABLE (
  check_in_start_time TIME,
  check_in_end_time TIME,
  shift_start_time TIME,
  shift_end_time TIME,
  late_threshold_minutes INTEGER,
  early_checkout_threshold_minutes INTEGER,
  overtime_start_minutes INTEGER,
  work_days JSONB,
  auto_checkout_enabled BOOLEAN,
  auto_checkout_time TIME
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.check_in_start_time,
    s.check_in_end_time,
    s.shift_start_time,
    s.shift_end_time,
    s.late_threshold_minutes,
    s.early_checkout_threshold_minutes,
    s.overtime_start_minutes,
    s.work_days,
    s.auto_checkout_enabled,
    s.auto_checkout_time
  FROM attendance_settings s
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_attendance_settings() TO authenticated;
