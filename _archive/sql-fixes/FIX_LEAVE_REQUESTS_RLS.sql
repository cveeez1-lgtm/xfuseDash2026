-- Fix RLS policies for leave_requests table to allow employees to submit leave requests

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Users can insert own leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Users can view all leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Admins can manage leave requests" ON leave_requests;
DROP POLICY IF EXISTS "Managers can manage leave requests" ON leave_requests;

-- Policy 1: Users can view their own leave requests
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

-- Policy 2: Users can insert their own leave requests
CREATE POLICY "Users can insert own leave requests"
ON leave_requests FOR INSERT TO authenticated
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- Policy 3: Admins and managers can update leave requests (for approval/rejection)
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

-- Policy 4: Only admins can delete leave requests
CREATE POLICY "Admins can delete leave requests"
ON leave_requests FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role = 'admin'
  )
);
