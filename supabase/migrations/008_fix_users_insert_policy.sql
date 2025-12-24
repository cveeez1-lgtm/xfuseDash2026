-- Fix users INSERT policy to allow service_role
-- Migration: 008_fix_users_insert_policy.sql
-- Created: 2025-11-12

-- Drop old policy
DROP POLICY IF EXISTS "users_insert_admin" ON users;

-- Create new policy that allows both:
-- 1. Authenticated admins to insert
-- 2. Service role to insert (for API routes)
CREATE POLICY "users_insert_admin_or_service"
  ON users FOR INSERT
  TO authenticated, service_role
  WITH CHECK (
    -- Allow if service_role (bypass check)
    current_setting('role') = 'service_role'
    OR
    -- Allow if authenticated user is admin
    is_admin()
  );

-- Note: Service role will be used by the API route /api/users/create
-- which handles authentication and authorization checks before calling Supabase
