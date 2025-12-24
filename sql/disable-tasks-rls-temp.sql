-- =============================================
-- QUICK FIX: Disable RLS temporarily for testing
-- Run this first to test if task creation works
-- =============================================

-- Disable RLS on tasks table
ALTER TABLE tasks DISABLE ROW LEVEL SECURITY;

-- Also disable on related tables
ALTER TABLE subtasks DISABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments DISABLE ROW LEVEL SECURITY;

-- After testing, you can re-enable with:
-- ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
