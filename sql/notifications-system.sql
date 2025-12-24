-- ========================================
-- Notifications System Database Schema
-- ========================================
-- Run this in Supabase SQL Editor

-- Check if notifications table exists and drop it first for clean install
DROP TABLE IF EXISTS notification_preferences CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;

-- Create notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  type TEXT NOT NULL CHECK (type IN (
    'task_assigned', 'task_completed', 'task_comment', 'task_due_soon', 'task_overdue',
    'client_added', 'client_updated', 'follow_up_reminder', 'meeting_reminder',
    'mention', 'system', 'announcement'
  )),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  
  -- Reference to related entity
  reference_id UUID,
  reference_type TEXT CHECK (reference_type IN ('task', 'client', 'user', 'meeting', 'follow_up')),
  
  -- Who triggered this notification
  actor_id UUID,
  
  -- Additional data
  metadata JSONB,
  action_url TEXT,
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  read_at TIMESTAMP WITH TIME ZONE
);

-- Create notification_preferences table
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  
  -- Email notifications
  email_enabled BOOLEAN DEFAULT TRUE,
  email_task_assigned BOOLEAN DEFAULT TRUE,
  email_task_completed BOOLEAN DEFAULT TRUE,
  email_task_comment BOOLEAN DEFAULT TRUE,
  email_follow_up_reminder BOOLEAN DEFAULT TRUE,
  email_meeting_reminder BOOLEAN DEFAULT TRUE,
  email_announcements BOOLEAN DEFAULT TRUE,
  
  -- Push notifications
  push_enabled BOOLEAN DEFAULT TRUE,
  push_task_assigned BOOLEAN DEFAULT TRUE,
  push_task_completed BOOLEAN DEFAULT TRUE,
  push_task_comment BOOLEAN DEFAULT TRUE,
  push_follow_up_reminder BOOLEAN DEFAULT TRUE,
  push_meeting_reminder BOOLEAN DEFAULT TRUE,
  push_announcements BOOLEAN DEFAULT TRUE,
  
  -- In-app notifications
  inapp_enabled BOOLEAN DEFAULT TRUE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = FALSE;

-- Enable Row Level Security
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" ON notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update their own notifications" ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications" ON notifications
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for notification_preferences
CREATE POLICY "Users can view their own preferences" ON notification_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preferences" ON notification_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own preferences" ON notification_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_notification_preferences_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for auto-updating updated_at
DROP TRIGGER IF EXISTS update_notification_preferences_timestamp ON notification_preferences;
CREATE TRIGGER update_notification_preferences_timestamp
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_notification_preferences_updated_at();

-- ========================================
-- Helper Functions for Creating Notifications
-- ========================================

-- Function to create notification
CREATE OR REPLACE FUNCTION create_notification(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_reference_id UUID DEFAULT NULL,
  p_reference_type TEXT DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL,
  p_action_url TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO notifications (
    user_id, type, title, message, 
    reference_id, reference_type, actor_id, 
    metadata, action_url
  )
  VALUES (
    p_user_id, p_type, p_title, p_message,
    p_reference_id, p_reference_type, p_actor_id,
    p_metadata, p_action_url
  )
  RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(p_notification_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE notifications
  SET is_read = TRUE, read_at = NOW()
  WHERE id = p_notification_id AND user_id = auth.uid();
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark all notifications as read
CREATE OR REPLACE FUNCTION mark_all_notifications_read()
RETURNS INTEGER AS $$
DECLARE
  v_count INTEGER;
BEGIN
  UPDATE notifications
  SET is_read = TRUE, read_at = NOW()
  WHERE user_id = auth.uid() AND is_read = FALSE;
  
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get unread notifications count
CREATE OR REPLACE FUNCTION get_unread_notifications_count()
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)::INTEGER
    FROM notifications
    WHERE user_id = auth.uid() AND is_read = FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- Trigger Functions for Auto-Notifications
-- ========================================

-- Trigger function for task assignment notification
CREATE OR REPLACE FUNCTION notify_task_assigned()
RETURNS TRIGGER AS $$
DECLARE
  v_task_title TEXT;
  v_assigner_name TEXT;
BEGIN
  -- Only notify if assigned_to changed and is not null
  IF NEW.assigned_to IS NOT NULL AND 
     (OLD.assigned_to IS NULL OR OLD.assigned_to != NEW.assigned_to) AND
     NEW.assigned_to != NEW.created_by THEN
    
    SELECT name INTO v_assigner_name FROM users WHERE id = auth.uid();
    
    PERFORM create_notification(
      NEW.assigned_to,
      'task_assigned',
      'مهمة جديدة',
      'تم تعيين مهمة "' || NEW.title || '" لك',
      NEW.id,
      'task',
      auth.uid(),
      jsonb_build_object('task_title', NEW.title, 'priority', NEW.priority),
      '/tasks?task=' || NEW.id::TEXT
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for task assignment
DROP TRIGGER IF EXISTS task_assigned_notification ON tasks;
CREATE TRIGGER task_assigned_notification
  AFTER INSERT OR UPDATE OF assigned_to ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION notify_task_assigned();

-- Trigger function for task completion notification
CREATE OR REPLACE FUNCTION notify_task_completed()
RETURNS TRIGGER AS $$
BEGIN
  -- Only notify if status changed to completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' AND NEW.created_by != auth.uid() THEN
    PERFORM create_notification(
      NEW.created_by,
      'task_completed',
      'مهمة مكتملة',
      'تم إكمال المهمة "' || NEW.title || '"',
      NEW.id,
      'task',
      auth.uid(),
      jsonb_build_object('task_title', NEW.title),
      '/tasks?task=' || NEW.id::TEXT
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for task completion
DROP TRIGGER IF EXISTS task_completed_notification ON tasks;
CREATE TRIGGER task_completed_notification
  AFTER UPDATE OF status ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION notify_task_completed();

-- Trigger function for task comment notification
CREATE OR REPLACE FUNCTION notify_task_comment()
RETURNS TRIGGER AS $$
DECLARE
  v_task RECORD;
BEGIN
  SELECT id, title, created_by, assigned_to INTO v_task
  FROM tasks WHERE id = NEW.task_id;
  
  -- Notify task creator if different from commenter
  IF v_task.created_by != NEW.user_id THEN
    PERFORM create_notification(
      v_task.created_by,
      'task_comment',
      'تعليق جديد',
      'تعليق جديد على المهمة "' || v_task.title || '"',
      v_task.id,
      'task',
      NEW.user_id,
      jsonb_build_object('task_title', v_task.title, 'comment_preview', LEFT(NEW.content, 100)),
      '/tasks?task=' || v_task.id::TEXT
    );
  END IF;
  
  -- Notify assigned user if different from commenter and creator
  IF v_task.assigned_to IS NOT NULL AND 
     v_task.assigned_to != NEW.user_id AND 
     v_task.assigned_to != v_task.created_by THEN
    PERFORM create_notification(
      v_task.assigned_to,
      'task_comment',
      'تعليق جديد',
      'تعليق جديد على المهمة "' || v_task.title || '"',
      v_task.id,
      'task',
      NEW.user_id,
      jsonb_build_object('task_title', v_task.title, 'comment_preview', LEFT(NEW.content, 100)),
      '/tasks?task=' || v_task.id::TEXT
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for task comments
DROP TRIGGER IF EXISTS task_comment_notification ON task_comments;
CREATE TRIGGER task_comment_notification
  AFTER INSERT ON task_comments
  FOR EACH ROW
  EXECUTE FUNCTION notify_task_comment();

-- ========================================
-- Enable Realtime for notifications
-- ========================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
