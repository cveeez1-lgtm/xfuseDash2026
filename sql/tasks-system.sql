-- ========================================
-- Tasks System Database Schema
-- ========================================
-- Run this in Supabase SQL Editor

-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'completed', 'cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'client', 'marketing', 'content', 'design', 'development', 'meeting', 'follow_up')),
  
  -- Relationships
  assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  
  -- Dates
  due_date DATE,
  start_date DATE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Additional info
  estimated_hours NUMERIC(5, 2),
  actual_hours NUMERIC(5, 2),
  tags TEXT[],
  attachments TEXT[],
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100)
);

-- Create subtasks table
CREATE TABLE IF NOT EXISTS subtasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create task_comments table
CREATE TABLE IF NOT EXISTS task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_client_id ON tasks(client_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_subtasks_task_id ON subtasks(task_id);
CREATE INDEX IF NOT EXISTS idx_task_comments_task_id ON task_comments(task_id);

-- Enable Row Level Security
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for tasks
CREATE POLICY "Users can view all tasks" ON tasks
  FOR SELECT USING (true);

CREATE POLICY "Users can create tasks" ON tasks
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own tasks or assigned tasks" ON tasks
  FOR UPDATE USING (
    auth.uid() = created_by 
    OR auth.uid() = assigned_to
    OR EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator', 'team_leader')
    )
  );

CREATE POLICY "Admins can delete tasks" ON tasks
  FOR DELETE USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- RLS Policies for subtasks
CREATE POLICY "Users can view subtasks" ON subtasks
  FOR SELECT USING (true);

CREATE POLICY "Users can manage subtasks of their tasks" ON subtasks
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tasks 
      WHERE tasks.id = subtasks.task_id 
      AND (tasks.created_by = auth.uid() OR tasks.assigned_to = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator', 'team_leader')
    )
  );

-- RLS Policies for task_comments
CREATE POLICY "Users can view task comments" ON task_comments
  FOR SELECT USING (true);

CREATE POLICY "Users can create comments" ON task_comments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments" ON task_comments
  FOR DELETE USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'moderator')
    )
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-updating updated_at
DROP TRIGGER IF EXISTS update_tasks_timestamp ON tasks;
CREATE TRIGGER update_tasks_timestamp
  BEFORE UPDATE ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_tasks_updated_at();

-- Function to calculate task progress from subtasks
CREATE OR REPLACE FUNCTION update_task_progress()
RETURNS TRIGGER AS $$
DECLARE
  total_subtasks INTEGER;
  completed_subtasks INTEGER;
  new_progress INTEGER;
BEGIN
  SELECT COUNT(*), COUNT(*) FILTER (WHERE is_completed = true)
  INTO total_subtasks, completed_subtasks
  FROM subtasks
  WHERE task_id = COALESCE(NEW.task_id, OLD.task_id);

  IF total_subtasks > 0 THEN
    new_progress := ROUND((completed_subtasks::NUMERIC / total_subtasks::NUMERIC) * 100);
  ELSE
    new_progress := 0;
  END IF;

  UPDATE tasks
  SET progress = new_progress
  WHERE id = COALESCE(NEW.task_id, OLD.task_id);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-updating task progress
DROP TRIGGER IF EXISTS update_task_progress_trigger ON subtasks;
CREATE TRIGGER update_task_progress_trigger
  AFTER INSERT OR UPDATE OR DELETE ON subtasks
  FOR EACH ROW
  EXECUTE FUNCTION update_task_progress();

-- ========================================
-- Sample Data (Optional)
-- ========================================
-- Uncomment to add sample tasks

/*
INSERT INTO tasks (title, description, status, priority, category, created_by)
SELECT 
  'مهمة تجريبية ' || generate_series,
  'وصف المهمة التجريبية',
  (ARRAY['todo', 'in_progress', 'review', 'completed'])[floor(random() * 4 + 1)],
  (ARRAY['low', 'medium', 'high', 'urgent'])[floor(random() * 4 + 1)],
  (ARRAY['general', 'client', 'marketing', 'content', 'design'])[floor(random() * 5 + 1)],
  (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
FROM generate_series(1, 10);
*/
