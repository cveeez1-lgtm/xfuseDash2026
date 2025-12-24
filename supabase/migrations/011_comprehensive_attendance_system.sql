-- ========================================
-- COMPREHENSIVE ATTENDANCE SYSTEM UPGRADE
-- This migration extends the existing attendance system
-- ========================================

-- IMPORTANT: Run migration 006_attendance_table.sql first if not already done

-- ========================================
-- 1. EXTEND ATTENDANCE TABLE
-- ========================================

-- Add new columns to existing attendance table
ALTER TABLE attendance 
ADD COLUMN IF NOT EXISTS work_location TEXT CHECK (work_location IN ('office', 'remote', 'client_visit')),
ADD COLUMN IF NOT EXISTS late_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS overtime_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_late BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS auto_checkout BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS work_hours INTERVAL,
ADD COLUMN IF NOT EXISTS regular_hours INTERVAL,
ADD COLUMN IF NOT EXISTS overtime_hours INTERVAL,
ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0;

-- ========================================
-- 2. EXTEND USERS TABLE FOR LEAVE BALANCE
-- ========================================

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS vacation_balance INTEGER DEFAULT 21,
ADD COLUMN IF NOT EXISTS sick_leave_balance INTEGER DEFAULT 14;

-- ========================================
-- 3. EXTEND LEAVE_REQUESTS TABLE
-- ========================================

ALTER TABLE leave_requests
ADD COLUMN IF NOT EXISTS days_count INTEGER;

-- ========================================
-- 4. CREATE SHIFTS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  start_time TIME NOT NULL DEFAULT '09:00:00',
  end_time TIME NOT NULL DEFAULT '18:00:00',
  check_in_window_start TIME NOT NULL DEFAULT '08:00:00',
  check_in_window_end TIME NOT NULL DEFAULT '09:00:00',
  check_out_time TIME NOT NULL DEFAULT '18:00:00',
  auto_checkout_time TIME NOT NULL DEFAULT '16:00:00',
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default shift if not exists
INSERT INTO shifts (name, start_time, end_time, check_in_window_start, check_in_window_end, check_out_time, auto_checkout_time, is_default)
SELECT 'Default Shift (9 AM - 6 PM)', '09:00:00', '18:00:00', '08:00:00', '09:00:00', '18:00:00', '16:00:00', true
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE is_default = true);

-- ========================================
-- 5. CREATE USER SHIFTS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS user_shifts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shift_id UUID NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  effective_to DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, effective_from)
);

CREATE INDEX IF NOT EXISTS idx_user_shifts_user_id ON user_shifts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_shifts_dates ON user_shifts(effective_from, effective_to);

-- ========================================
-- 6. CREATE HOLIDAYS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS holidays (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  date DATE NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);

-- ========================================
-- 7. CREATE ATTENDANCE_ADJUSTMENTS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS attendance_adjustments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attendance_id UUID NOT NULL REFERENCES attendance(id) ON DELETE CASCADE,
  adjusted_by UUID NOT NULL REFERENCES users(id),
  adjustment_type TEXT CHECK (adjustment_type IN ('manual_check_in', 'manual_check_out', 'correction', 'override')),
  reason TEXT NOT NULL,
  old_check_in TIMESTAMPTZ,
  new_check_in TIMESTAMPTZ,
  old_check_out TIMESTAMPTZ,
  new_check_out TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_attendance ON attendance_adjustments(attendance_id);
CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_adjuster ON attendance_adjustments(adjusted_by);

-- ========================================
-- 8. CREATE GAMIFICATION TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS attendance_points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attendance_points_user ON attendance_points(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_points_date ON attendance_points(date);

-- ========================================
-- 9. RLS POLICIES
-- ========================================

-- Shifts RLS
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view shifts" ON shifts;
CREATE POLICY "Everyone can view shifts"
ON shifts FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can manage shifts" ON shifts;
CREATE POLICY "Admins can manage shifts"
ON shifts FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- User shifts RLS
ALTER TABLE user_shifts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own shift assignments" ON user_shifts;
CREATE POLICY "Users can view own shift assignments"
ON user_shifts FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR EXISTS (
  SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
));

DROP POLICY IF EXISTS "Admins can manage user shifts" ON user_shifts;
CREATE POLICY "Admins can manage user shifts"
ON user_shifts FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- Holidays RLS
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Everyone can view holidays" ON holidays;
CREATE POLICY "Everyone can view holidays"
ON holidays FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can manage holidays" ON holidays;
CREATE POLICY "Admins can manage holidays"
ON holidays FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- Attendance adjustments RLS
ALTER TABLE attendance_adjustments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view adjustments to their attendance" ON attendance_adjustments;
CREATE POLICY "Users can view adjustments to their attendance"
ON attendance_adjustments FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM attendance
    WHERE attendance.id = attendance_adjustments.attendance_id
    AND attendance.user_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

DROP POLICY IF EXISTS "Admins can create adjustments" ON attendance_adjustments;
CREATE POLICY "Admins can create adjustments"
ON attendance_adjustments FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- Attendance points RLS
ALTER TABLE attendance_points ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own points" ON attendance_points;
CREATE POLICY "Users can view own points"
ON attendance_points FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR EXISTS (
  SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin'
));

-- ========================================
-- 10. FUNCTIONS
-- ========================================

-- Function to get user's active shift
CREATE OR REPLACE FUNCTION get_user_shift(p_user_id UUID, p_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  shift_id UUID,
  name TEXT,
  start_time TIME,
  end_time TIME,
  check_in_window_start TIME,
  check_in_window_end TIME,
  check_out_time TIME,
  auto_checkout_time TIME
) AS $$
BEGIN
  RETURN QUERY
  SELECT s.id, s.name, s.start_time, s.end_time, s.check_in_window_start, 
         s.check_in_window_end, s.check_out_time, s.auto_checkout_time
  FROM shifts s
  LEFT JOIN user_shifts us ON s.id = us.shift_id AND us.user_id = p_user_id
  WHERE (us.effective_from <= p_date AND (us.effective_to IS NULL OR us.effective_to >= p_date))
     OR (s.is_default = true AND NOT EXISTS (
       SELECT 1 FROM user_shifts 
       WHERE user_id = p_user_id 
       AND effective_from <= p_date 
       AND (effective_to IS NULL OR effective_to >= p_date)
     ))
  ORDER BY us.effective_from DESC NULLS LAST
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate late minutes
CREATE OR REPLACE FUNCTION calculate_late_minutes(
  p_check_in TIMESTAMPTZ,
  p_shift_start TIME
) RETURNS INTEGER AS $$
DECLARE
  v_check_in_time TIME;
  v_late_interval INTERVAL;
BEGIN
  v_check_in_time := p_check_in::TIME;
  
  IF v_check_in_time > p_shift_start THEN
    v_late_interval := v_check_in_time - p_shift_start;
    RETURN EXTRACT(EPOCH FROM v_late_interval)::INTEGER / 60;
  ELSE
    RETURN 0;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate overtime minutes
CREATE OR REPLACE FUNCTION calculate_overtime_minutes(
  p_check_out TIMESTAMPTZ,
  p_shift_end TIME
) RETURNS INTEGER AS $$
DECLARE
  v_check_out_time TIME;
  v_overtime_interval INTERVAL;
BEGIN
  IF p_check_out IS NULL THEN
    RETURN 0;
  END IF;
  
  v_check_out_time := p_check_out::TIME;
  
  IF v_check_out_time > p_shift_end THEN
    v_overtime_interval := v_check_out_time - p_shift_end;
    RETURN EXTRACT(EPOCH FROM v_overtime_interval)::INTEGER / 60;
  ELSE
    RETURN 0;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate work hours
CREATE OR REPLACE FUNCTION calculate_work_hours_interval(
  p_check_in TIMESTAMPTZ,
  p_check_out TIMESTAMPTZ,
  p_shift_end TIME
) RETURNS TABLE (
  total_hours INTERVAL,
  regular_hours INTERVAL,
  overtime_hours INTERVAL
) AS $$
DECLARE
  v_total INTERVAL;
  v_shift_end_ts TIMESTAMPTZ;
BEGIN
  IF p_check_out IS NULL THEN
    RETURN QUERY SELECT NULL::INTERVAL, NULL::INTERVAL, NULL::INTERVAL;
    RETURN;
  END IF;
  
  v_total := p_check_out - p_check_in;
  v_shift_end_ts := (DATE(p_check_in) || ' ' || p_shift_end)::TIMESTAMPTZ;
  
  IF p_check_out <= v_shift_end_ts THEN
    RETURN QUERY SELECT v_total, v_total, '0'::INTERVAL;
  ELSE
    RETURN QUERY SELECT 
      v_total,
      v_shift_end_ts - p_check_in,
      p_check_out - v_shift_end_ts;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to auto-checkout employees who forgot
CREATE OR REPLACE FUNCTION auto_checkout_missed_employees()
RETURNS void AS $$
DECLARE
  v_record RECORD;
  v_shift RECORD;
  v_auto_checkout_time TIMESTAMPTZ;
BEGIN
  FOR v_record IN 
    SELECT a.id, a.user_id
    FROM attendance a
    WHERE a.date = CURRENT_DATE
    AND a.check_in IS NOT NULL
    AND a.check_out IS NULL
  LOOP
    SELECT * INTO v_shift FROM get_user_shift(v_record.user_id, CURRENT_DATE);
    
    IF v_shift IS NOT NULL AND CURRENT_TIME > v_shift.check_out_time THEN
      v_auto_checkout_time := (CURRENT_DATE || ' ' || v_shift.auto_checkout_time)::TIMESTAMPTZ;
      
      UPDATE attendance
      SET 
        check_out = v_auto_checkout_time,
        auto_checkout = true,
        updated_at = NOW()
      WHERE id = v_record.id;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to update attendance calculations
CREATE OR REPLACE FUNCTION update_attendance_calculations()
RETURNS TRIGGER AS $$
DECLARE
  v_shift RECORD;
  v_hours RECORD;
BEGIN
  SELECT * INTO v_shift FROM get_user_shift(NEW.user_id, NEW.date);
  
  IF v_shift IS NOT NULL AND NEW.check_in IS NOT NULL THEN
    NEW.late_minutes := calculate_late_minutes(NEW.check_in, v_shift.start_time);
    NEW.is_late := NEW.late_minutes > 0;
  END IF;
  
  IF v_shift IS NOT NULL AND NEW.check_out IS NOT NULL THEN
    NEW.overtime_minutes := calculate_overtime_minutes(NEW.check_out, v_shift.end_time);
    
    SELECT * INTO v_hours FROM calculate_work_hours_interval(
      NEW.check_in, 
      NEW.check_out, 
      v_shift.end_time
    );
    
    NEW.work_hours := v_hours.total_hours;
    NEW.regular_hours := v_hours.regular_hours;
    NEW.overtime_hours := v_hours.overtime_hours;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create/replace trigger for attendance calculations
DROP TRIGGER IF EXISTS attendance_calculations_trigger ON attendance;
CREATE TRIGGER attendance_calculations_trigger
BEFORE INSERT OR UPDATE ON attendance
FOR EACH ROW
EXECUTE FUNCTION update_attendance_calculations();

-- Function to award points
CREATE OR REPLACE FUNCTION award_attendance_points()
RETURNS TRIGGER AS $$
BEGIN
  -- Only award points if this is a new check-in (not an update)
  IF NEW.check_in IS NOT NULL AND NOT NEW.is_late AND 
     (TG_OP = 'INSERT' OR OLD.check_in IS NULL) THEN
    INSERT INTO attendance_points (user_id, points, reason, date)
    VALUES (NEW.user_id, 10, 'On-time check-in', NEW.date);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS award_points_trigger ON attendance;
CREATE TRIGGER award_points_trigger
AFTER INSERT OR UPDATE ON attendance
FOR EACH ROW
WHEN (NEW.check_in IS NOT NULL)
EXECUTE FUNCTION award_attendance_points();

-- Function to calculate leave days
CREATE OR REPLACE FUNCTION calculate_leave_days()
RETURNS TRIGGER AS $$
BEGIN
  NEW.days_count := (NEW.end_date - NEW.start_date) + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS calculate_leave_days_trigger ON leave_requests;
CREATE TRIGGER calculate_leave_days_trigger
BEFORE INSERT OR UPDATE ON leave_requests
FOR EACH ROW
EXECUTE FUNCTION calculate_leave_days();

-- ========================================
-- 11. INDEXES FOR PERFORMANCE
-- ========================================

CREATE INDEX IF NOT EXISTS idx_attendance_work_location ON attendance(work_location);
CREATE INDEX IF NOT EXISTS idx_attendance_is_late ON attendance(is_late);
CREATE INDEX IF NOT EXISTS idx_attendance_date_user ON attendance(date, user_id);

-- ========================================
-- 12. COMMENTS
-- ========================================

COMMENT ON TABLE shifts IS 'Work shift definitions with time windows';
COMMENT ON TABLE user_shifts IS 'Assignment of shifts to users';
COMMENT ON TABLE holidays IS 'Company holidays and non-working days';
COMMENT ON TABLE attendance_adjustments IS 'Manual adjustments to attendance records';
COMMENT ON TABLE attendance_points IS 'Gamification points for attendance';
COMMENT ON COLUMN attendance.work_location IS 'Where the employee is working: office, remote, or client_visit';
COMMENT ON COLUMN attendance.late_minutes IS 'Minutes late calculated from shift start time';
COMMENT ON COLUMN attendance.overtime_minutes IS 'Minutes worked after shift end time';
COMMENT ON COLUMN attendance.auto_checkout IS 'Whether checkout was automatic due to missing manual checkout';

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Comprehensive Attendance System migration completed successfully!';
END $$;
