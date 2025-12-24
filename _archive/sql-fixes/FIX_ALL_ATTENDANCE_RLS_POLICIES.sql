-- =====================================================
-- Fix ALL RLS Policies for Attendance System
-- =====================================================
-- This file fixes RLS policies for:
-- 1. attendance table
-- 2. leave_requests table
-- 3. holidays table
-- =====================================================

-- =====================================================
-- 1. ATTENDANCE TABLE POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Users can view own attendance" ON attendance;
DROP POLICY IF EXISTS "Users can manage own attendance" ON attendance;
DROP POLICY IF EXISTS "Users can update own attendance" ON attendance;
DROP POLICY IF EXISTS "Users can insert own attendance" ON attendance;
DROP POLICY IF EXISTS "Admins can view all attendance" ON attendance;
DROP POLICY IF EXISTS "Managers can view all attendance" ON attendance;

-- Policy: Users can view their own attendance records
CREATE POLICY "Users can view own attendance"
ON attendance FOR SELECT TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
  OR
  -- Admins and managers can view all attendance
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role IN ('admin', 'manager')
  )
);

-- Policy: Users can insert their own attendance records
CREATE POLICY "Users can insert own attendance"
ON attendance FOR INSERT TO authenticated
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- Policy: Users can update their own attendance records (for check-out)
CREATE POLICY "Users can update own attendance"
ON attendance FOR UPDATE TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
)
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- Policy: Only admins can delete attendance records
CREATE POLICY "Admins can delete attendance"
ON attendance FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- =====================================================
-- 2. LEAVE_REQUESTS TABLE POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Users can view own leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Users can insert own leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Users can view all leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins can manage leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Managers can manage leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins and managers can update leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins can delete leave requests" ON leave_requests;

-- Policy: Users can view their own leave requests, admins/managers can view all
CREATE POLICY "Users can view own leave requests"
ON leave_requests FOR SELECT TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
  OR
  -- Admins and managers can view all requests
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role IN ('admin', 'manager')
  )
);

-- Policy: Users can insert their own leave requests
CREATE POLICY "Users can insert own leave requests"
ON leave_requests FOR INSERT TO authenticated
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- Policy: Admins and managers can update leave requests (for approval/rejection)
CREATE POLICY "Admins and managers can update leave requests"
ON leave_requests FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role IN ('admin', 'manager')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role IN ('admin', 'manager')
  )
);

-- Policy: Only admins can delete leave requests
CREATE POLICY "Admins can delete leave requests"
ON leave_requests FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- =====================================================
-- 3. HOLIDAYS TABLE POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Everyone can view holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can manage holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can insert holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can update holidays" ON holidays;
DROP POLICY IF EXISTS "Admins can delete holidays" ON holidays;

-- Policy: Everyone can view holidays
CREATE POLICY "Everyone can view holidays"
ON holidays FOR SELECT TO authenticated
USING (true);

-- Policy: Only admins can insert holidays
CREATE POLICY "Admins can insert holidays"
ON holidays FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- Policy: Only admins can update holidays
CREATE POLICY "Admins can update holidays"
ON holidays FOR UPDATE TO authenticated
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

-- Policy: Only admins can delete holidays
CREATE POLICY "Admins can delete holidays"
ON holidays FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
-- Run these queries to verify the policies are created correctly:

-- View all policies for attendance table
-- SELECT * FROM pg_policies WHERE tablename = 'attendance';

-- View all policies for leave_requests table
-- SELECT * FROM pg_policies WHERE tablename = 'leave_requests';

-- View all policies for holidays table
-- SELECT * FROM pg_policies WHERE tablename = 'holidays';
