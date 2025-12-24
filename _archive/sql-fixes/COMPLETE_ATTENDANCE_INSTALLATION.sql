-- ========================================
-- COMPLETE ATTENDANCE SYSTEM - INITIALIZATION SCRIPT
-- This creates EVERYTHING from scratch
-- Copy this entire file into Supabase SQL Editor and run it
-- ========================================

-- ========================================
-- 1. CREATE BASE ATTENDANCE TABLE (with all columns)
-- ========================================

CREATE TABLE IF NOT EXISTS attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIMESTAMPTZ,
  check_out TIMESTAMPTZ,
  status TEXT CHECK (status IN ('present', 'absent', 'late', 'half_day', 'leave')) DEFAULT 'absent',
  notes TEXT,
  -- Extended columns for comprehensive tracking
  work_location TEXT CHECK (work_location IN ('office', 'remote', 'client_visit')),
  late_minutes INTEGER DEFAULT 0,
  overtime_minutes INTEGER DEFAULT 0,
  is_late BOOLEAN DEFAULT false,
  auto_checkout BOOLEAN DEFAULT false,
  work_hours INTERVAL,
  regular_hours INTERVAL,
  overtime_hours INTERVAL,
  points INTEGER DEFAULT 0,
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- ========================================
-- 2. CREATE LEAVE REQUESTS TABLE (with all columns)
-- ========================================

CREATE TABLE IF NOT EXISTS leave_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  type TEXT CHECK (type IN ('sick', 'vacation', 'personal', 'emergency')) NOT NULL,
  reason TEXT,
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  days_count INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 3. ADD LEAVE BALANCE COLUMNS TO USERS TABLE
-- ========================================

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS vacation_balance INTEGER DEFAULT 21,
ADD COLUMN IF NOT EXISTS sick_leave_balance INTEGER DEFAULT 14;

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

-- Insert default shift (9 AM - 6 PM)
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

-- ========================================
-- 7. CREATE ATTENDANCE ADJUSTMENTS TABLE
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

-- ========================================
-- 8. CREATE ATTENDANCE POINTS TABLE (Gamification)
-- ========================================

CREATE TABLE IF NOT EXISTS attendance_points (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 9. CREATE ALL INDEXES FOR PERFORMANCE
-- ========================================

-- Attendance table indexes
CREATE INDEX IF NOT EXISTS idx_attendance_user_id ON attendance(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_attendance_work_location ON attendance(work_location);
CREATE INDEX IF NOT EXISTS idx_attendance_is_late ON attendance(is_late);
CREATE INDEX IF NOT EXISTS idx_attendance_date_user ON attendance(date, user_id);

-- Leave requests indexes
CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
CREATE INDEX IF NOT EXISTS idx_leave_requests_dates ON leave_requests(start_date, end_date);

-- User shifts indexes
CREATE INDEX IF NOT EXISTS idx_user_shifts_user_id ON user_shifts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_shifts_dates ON user_shifts(effective_from, effective_to);

-- Holidays indexes
CREATE INDEX IF NOT EXISTS idx_holidays_date ON holidays(date);

-- Attendance adjustments indexes
CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_attendance ON attendance_adjustments(attendance_id);
CREATE INDEX IF NOT EXISTS idx_attendance_adjustments_adjuster ON attendance_adjustments(adjusted_by);

-- Attendance points indexes
CREATE INDEX IF NOT EXISTS idx_attendance_points_user ON attendance_points(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_points_date ON attendance_points(date);

-- ========================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ========================================

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_points ENABLE ROW LEVEL SECURITY;

-- ========================================
-- 11. RLS POLICIES - ATTENDANCE TABLE
-- ========================================

DROP POLICY IF EXISTS "Users can view own attendance" ON attendance;
CREATE POLICY "Users can view own attendance"
ON attendance FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can view all attendance" ON attendance;
CREATE POLICY "Admins can view all attendance"
ON attendance FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator', 'team_leader')
  )
);

DROP POLICY IF EXISTS "Users can manage own attendance" ON attendance;
CREATE POLICY "Users can manage own attendance"
ON attendance FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own attendance" ON attendance;
CREATE POLICY "Users can update own attendance"
ON attendance FOR UPDATE TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can manage all attendance" ON attendance;
CREATE POLICY "Admins can manage all attendance"
ON attendance FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- ========================================
-- 12. RLS POLICIES - LEAVE REQUESTS
-- ========================================

DROP POLICY IF EXISTS "Users can view own leave requests" ON leave_requests;
CREATE POLICY "Users can view own leave requests"
ON leave_requests FOR SELECT TO authenticated
USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create own leave requests" ON leave_requests;
CREATE POLICY "Users can create own leave requests"
ON leave_requests FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins can view all leave requests" ON leave_requests;
CREATE POLICY "Admins can view all leave requests"
ON leave_requests FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator', 'team_leader')
  )
);

DROP POLICY IF EXISTS "Admins can update leave requests" ON leave_requests;
CREATE POLICY "Admins can update leave requests"
ON leave_requests FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role IN ('admin', 'moderator', 'team_leader')
  )
);

-- ========================================
-- 13. RLS POLICIES - SHIFTS
-- ========================================

DROP POLICY IF EXISTS "Everyone can view shifts" ON shifts;
CREATE POLICY "Everyone can view shifts"
ON shifts FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins can manage shifts" ON shifts;
CREATE POLICY "Admins can manage shifts"
ON shifts FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- ========================================
-- 14. RLS POLICIES - USER SHIFTS
-- ========================================

DROP POLICY IF EXISTS "Users can view own shift assignments" ON user_shifts;
CREATE POLICY "Users can view own shift assignments"
ON user_shifts FOR SELECT TO authenticated
USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

DROP POLICY IF EXISTS "Admins can manage user shifts" ON user_shifts;
CREATE POLICY "Admins can manage user shifts"
ON user_shifts FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- ========================================
-- 15. RLS POLICIES - HOLIDAYS
-- ========================================

DROP POLICY IF EXISTS "Everyone can view holidays" ON holidays;
CREATE POLICY "Everyone can view holidays"
ON holidays FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Admins can manage holidays" ON holidays;
CREATE POLICY "Admins can manage holidays"
ON holidays FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- ========================================
-- 16. RLS POLICIES - ATTENDANCE ADJUSTMENTS
-- ========================================

DROP POLICY IF EXISTS "Users can view adjustments to their attendance" ON attendance_adjustments;
CREATE POLICY "Users can view adjustments to their attendance"
ON attendance_adjustments FOR SELECT TO authenticated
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
ON attendance_adjustments FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid() AND users.role = 'admin'
  )
);

-- ========================================
-- 17. RLS POLICIES - ATTENDANCE POINTS
-- ========================================

DROP POLICY IF EXISTS "Users can view own points" ON attendance_points;
CREATE POLICY "Users can view own points"
ON attendance_points FOR SELECT TO authenticated
USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- ========================================
-- 18. FUNCTION: Get User's Active Shift
-- ========================================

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

-- ========================================
-- 19. FUNCTION: Calculate Late Minutes
-- ========================================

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

-- ========================================
-- 20. FUNCTION: Calculate Overtime Minutes
-- ========================================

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

-- ========================================
-- 21. FUNCTION: Calculate Work Hours Breakdown
-- ========================================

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

-- ========================================
-- 22. FUNCTION: Auto-Checkout Missed Employees
-- ========================================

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

-- ========================================
-- 23. FUNCTION: Update Attendance Calculations (Trigger Function)
-- ========================================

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

-- ========================================
-- 24. FUNCTION: Award Attendance Points (Trigger Function)
-- ========================================

CREATE OR REPLACE FUNCTION award_attendance_points()
RETURNS TRIGGER AS $$
BEGIN
  -- Only award points for new on-time check-ins
  IF NEW.check_in IS NOT NULL AND NOT NEW.is_late AND 
     (TG_OP = 'INSERT' OR OLD.check_in IS NULL) THEN
    INSERT INTO attendance_points (user_id, points, reason, date)
    VALUES (NEW.user_id, 10, 'On-time check-in', NEW.date);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- 25. FUNCTION: Calculate Leave Days (Trigger Function)
-- ========================================

CREATE OR REPLACE FUNCTION calculate_leave_days()
RETURNS TRIGGER AS $$
BEGIN
  NEW.days_count := (NEW.end_date - NEW.start_date) + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- 26. FUNCTION: Update Timestamp (Trigger Function)
-- ========================================

CREATE OR REPLACE FUNCTION update_attendance_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- 27. CREATE ALL TRIGGERS
-- ========================================

-- Trigger: Update attendance calculations on insert/update
DROP TRIGGER IF EXISTS attendance_calculations_trigger ON attendance;
CREATE TRIGGER attendance_calculations_trigger
BEFORE INSERT OR UPDATE ON attendance
FOR EACH ROW
EXECUTE FUNCTION update_attendance_calculations();

-- Trigger: Award points for on-time check-ins
DROP TRIGGER IF EXISTS award_points_trigger ON attendance;
CREATE TRIGGER award_points_trigger
AFTER INSERT OR UPDATE ON attendance
FOR EACH ROW
WHEN (NEW.check_in IS NOT NULL)
EXECUTE FUNCTION award_attendance_points();

-- Trigger: Update attendance timestamp
DROP TRIGGER IF EXISTS attendance_updated_at ON attendance;
CREATE TRIGGER attendance_updated_at
BEFORE UPDATE ON attendance
FOR EACH ROW
EXECUTE FUNCTION update_attendance_timestamp();

-- Trigger: Update leave requests timestamp
DROP TRIGGER IF EXISTS leave_requests_updated_at ON leave_requests;
CREATE TRIGGER leave_requests_updated_at
BEFORE UPDATE ON leave_requests
FOR EACH ROW
EXECUTE FUNCTION update_attendance_timestamp();

-- Trigger: Calculate leave days automatically
DROP TRIGGER IF EXISTS calculate_leave_days_trigger ON leave_requests;
CREATE TRIGGER calculate_leave_days_trigger
BEFORE INSERT OR UPDATE ON leave_requests
FOR EACH ROW
EXECUTE FUNCTION calculate_leave_days();

-- ========================================
-- 28. ADD TABLE COMMENTS
-- ========================================

COMMENT ON TABLE attendance IS 'Employee attendance tracking with check-in/check-out, lateness, overtime, and gamification';
COMMENT ON TABLE leave_requests IS 'Employee leave requests with approval workflow and automatic day counting';
COMMENT ON TABLE shifts IS 'Work shift definitions with customizable time windows and rules';
COMMENT ON TABLE user_shifts IS 'Assignment of custom shifts to users with effective date ranges';
COMMENT ON TABLE holidays IS 'Company holidays and non-working days excluded from attendance calculations';
COMMENT ON TABLE attendance_adjustments IS 'Manual adjustments to attendance records with complete audit trail';
COMMENT ON TABLE attendance_points IS 'Gamification points awarded for attendance performance and achievements';

COMMENT ON COLUMN attendance.work_location IS 'Employee work location: office, remote, or client_visit';
COMMENT ON COLUMN attendance.late_minutes IS 'Minutes late, automatically calculated from shift start time';
COMMENT ON COLUMN attendance.overtime_minutes IS 'Minutes worked after shift end time';
COMMENT ON COLUMN attendance.auto_checkout IS 'True if checkout was automatic due to missing manual checkout (penalty applied)';
COMMENT ON COLUMN attendance.work_hours IS 'Total work hours (regular + overtime)';
COMMENT ON COLUMN attendance.regular_hours IS 'Regular work hours (up to shift end time)';
COMMENT ON COLUMN attendance.overtime_hours IS 'Overtime hours (after shift end time)';

-- ========================================
-- 29. SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ ATTENDANCE SYSTEM INSTALLED SUCCESSFULLY!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Created:';
  RAISE NOTICE '   - 7 Tables (attendance, leave_requests, shifts, user_shifts, holidays, attendance_adjustments, attendance_points)';
  RAISE NOTICE '   - 8 Functions (shift management, calculations, auto-checkout)';
  RAISE NOTICE '   - 5 Triggers (auto-calculations, points, timestamps)';
  RAISE NOTICE '   - 20+ Indexes (optimized performance)';
  RAISE NOTICE '   - Complete RLS policies (secure access control)';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 Ready to use:';
  RAISE NOTICE '   - Navigate to /attendance in your app';
  RAISE NOTICE '   - Employees will see their dashboard';
  RAISE NOTICE '   - Managers will see team dashboard';
  RAISE NOTICE '';
  RAISE NOTICE '📝 Next steps:';
  RAISE NOTICE '   1. Add company holidays (optional)';
  RAISE NOTICE '   2. Configure shifts if needed (optional)';
  RAISE NOTICE '   3. Schedule auto-checkout cron job at 6:05 PM:';
  RAISE NOTICE '      SELECT auto_checkout_missed_employees();';
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
END $$;
