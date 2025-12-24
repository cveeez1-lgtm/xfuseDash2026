-- Migration: RLS Policies for creative_ideas table
-- Created: 2025-01-13

-- ========================================
-- ENABLE RLS
-- ========================================

ALTER TABLE creative_ideas ENABLE ROW LEVEL SECURITY;

-- ========================================
-- RLS POLICIES
-- ========================================

-- 1. SELECT Policy - All authenticated users can view creative ideas
CREATE POLICY "Users can view creative ideas"
  ON creative_ideas
  FOR SELECT
  TO authenticated
  USING (true);

-- 2. INSERT Policy - All authenticated users can create creative ideas
CREATE POLICY "Users can create creative ideas"
  ON creative_ideas
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 3. UPDATE Policy - All authenticated users can update creative ideas
CREATE POLICY "Users can update creative ideas"
  ON creative_ideas
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 4. DELETE Policy - Only admins and moderators can delete creative ideas
CREATE POLICY "Admins and moderators can delete creative ideas"
  ON creative_ideas
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.uid = auth.uid()::TEXT
      AND users.role IN ('admin', 'moderator')
      AND users.active = true
    )
  );

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ RLS policies for creative_ideas created successfully!';
END $$;
