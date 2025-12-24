-- Fix RLS policies to use uid instead of id

DROP POLICY IF EXISTS "Users can view own attendance" ON attendance;
CREATE POLICY "Users can view own attendance"
ON attendance FOR SELECT TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can manage own attendance" ON attendance;
CREATE POLICY "Users can manage own attendance"
ON attendance FOR INSERT TO authenticated
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid = auth.uid()
  )
);

DROP POLICY IF EXISTS "Users can update own attendance" ON attendance;
CREATE POLICY "Users can update own attendance"
ON attendance FOR UPDATE TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid = auth.uid()
  )
);
