-- =============================================
-- Fix Tasks RLS Policies
-- The issue: created_by stores users.id (UUID from users table)
-- But auth.uid() returns the auth UUID which is stored in users.uid
-- We need to convert auth.uid() to users.id for comparisons
-- =============================================

-- Helper function to get user's database ID from auth UID
CREATE OR REPLACE FUNCTION get_user_db_id()
RETURNS UUID AS $$
  SELECT id FROM users WHERE uid = auth.uid()::text LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view all tasks" ON tasks;
DROP POLICY IF EXISTS "Users can create tasks" ON tasks;
DROP POLICY IF EXISTS "Users can update their own tasks or assigned tasks" ON tasks;
DROP POLICY IF EXISTS "Admins can delete tasks" ON tasks;

DROP POLICY IF EXISTS "Users can view subtasks" ON subtasks;
DROP POLICY IF EXISTS "Users can manage subtasks of their tasks" ON subtasks;

DROP POLICY IF EXISTS "Users can view task comments" ON task_comments;
DROP POLICY IF EXISTS "Users can create comments" ON task_comments;
DROP POLICY IF EXISTS "Users can delete own comments" ON task_comments;

-- Recreate RLS Policies for tasks using the helper function
CREATE POLICY "Users can view all tasks" ON tasks
  FOR SELECT USING (true);

CREATE POLICY "Users can create tasks" ON tasks
  FOR INSERT WITH CHECK (get_user_db_id() = created_by);

CREATE POLICY "Users can update their own tasks or assigned tasks" ON tasks
  FOR UPDATE USING (
    get_user_db_id() = created_by 
    OR get_user_db_id() = assigned_to
    OR EXISTS (
      SELECT 1 FROM users WHERE id = get_user_db_id() AND role IN ('admin', 'moderator', 'team_leader')
    )
  );

CREATE POLICY "Admins can delete tasks" ON tasks
  FOR DELETE USING (
    get_user_db_id() = created_by
    OR EXISTS (
      SELECT 1 FROM users WHERE id = get_user_db_id() AND role IN ('admin', 'moderator')
    )
  );

-- Recreate RLS Policies for subtasks
CREATE POLICY "Users can view subtasks" ON subtasks
  FOR SELECT USING (true);

CREATE POLICY "Users can manage subtasks of their tasks" ON subtasks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tasks 
      WHERE tasks.id = subtasks.task_id 
      AND (tasks.created_by = get_user_db_id() OR tasks.assigned_to = get_user_db_id())
    )
    OR EXISTS (
      SELECT 1 FROM users WHERE id = get_user_db_id() AND role IN ('admin', 'moderator', 'team_leader')
    )
  );

-- Recreate RLS Policies for task_comments
CREATE POLICY "Users can view task comments" ON task_comments
  FOR SELECT USING (true);

CREATE POLICY "Users can create comments" ON task_comments
  FOR INSERT WITH CHECK (get_user_db_id() = user_id);

CREATE POLICY "Users can delete own comments" ON task_comments
  FOR DELETE USING (
    get_user_db_id() = user_id
    OR EXISTS (
      SELECT 1 FROM users WHERE id = get_user_db_id() AND role IN ('admin', 'moderator')
    )
  );

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION get_user_db_id() TO authenticated;
