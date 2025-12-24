-- Enhance notifications system with priority, state, and preferences
-- Migration: 026_enhance_notifications_system.sql

-- ============================================
-- 1. Add new fields to notifications table
-- ============================================

-- Add priority field
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS priority TEXT CHECK (priority IN ('low', 'normal', 'high', 'critical')) DEFAULT 'normal';

-- Add state field
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS state TEXT CHECK (state IN ('unread', 'read', 'archived', 'snoozed')) DEFAULT 'unread';

-- Create index on priority and state for filtering
CREATE INDEX IF NOT EXISTS idx_notifications_priority ON notifications(priority);
CREATE INDEX IF NOT EXISTS idx_notifications_state ON notifications(state);

-- ============================================
-- 2. Create notification_preferences table
-- ============================================

CREATE TABLE IF NOT EXISTS notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  
  -- Channel preferences
  in_app_enabled BOOLEAN DEFAULT true,
  email_enabled BOOLEAN DEFAULT false,
  push_enabled BOOLEAN DEFAULT false,
  
  -- Type preferences
  new_client_enabled BOOLEAN DEFAULT true,
  task_assigned_enabled BOOLEAN DEFAULT true,
  status_update_enabled BOOLEAN DEFAULT true,
  message_enabled BOOLEAN DEFAULT true,
  reminder_enabled BOOLEAN DEFAULT true,
  system_enabled BOOLEAN DEFAULT true,
  
  -- Digest and quiet hours
  digest_frequency TEXT CHECK (digest_frequency IN ('none', 'daily', 'weekly')) DEFAULT 'none',
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index on user_id for quick lookups
CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON notification_preferences(user_id);

-- Enable RLS
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can view their own notification preferences"
  ON notification_preferences FOR SELECT
  TO authenticated
  USING (user_id = get_current_user_id());

DROP POLICY IF EXISTS "Users can update their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can update their own notification preferences"
  ON notification_preferences FOR UPDATE
  TO authenticated
  USING (user_id = get_current_user_id());

DROP POLICY IF EXISTS "Users can insert their own notification preferences" ON notification_preferences;
CREATE POLICY "Users can insert their own notification preferences"
  ON notification_preferences FOR INSERT
  TO authenticated
  WITH CHECK (user_id = get_current_user_id());

-- ============================================
-- 3. Create function to initialize preferences for new users
-- ============================================

CREATE OR REPLACE FUNCTION initialize_notification_preferences()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-initialize preferences
DROP TRIGGER IF EXISTS trigger_initialize_notification_preferences ON users;
CREATE TRIGGER trigger_initialize_notification_preferences
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION initialize_notification_preferences();

-- ============================================
-- 4. Helper function to check if notification should be sent
-- ============================================

CREATE OR REPLACE FUNCTION should_send_notification(
  p_user_id UUID,
  p_notification_type TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  v_preferences RECORD;
  v_enabled BOOLEAN;
BEGIN
  -- Get user preferences
  SELECT * INTO v_preferences
  FROM notification_preferences
  WHERE user_id = p_user_id;
  
  -- If no preferences found, default to true
  IF NOT FOUND THEN
    RETURN true;
  END IF;
  
  -- Check if in_app is enabled
  IF NOT v_preferences.in_app_enabled THEN
    RETURN false;
  END IF;
  
  -- Check specific notification type
  v_enabled := CASE p_notification_type
    WHEN 'new_client' THEN v_preferences.new_client_enabled
    WHEN 'task_assigned' THEN v_preferences.task_assigned_enabled
    WHEN 'status_update' THEN v_preferences.status_update_enabled
    WHEN 'message' THEN v_preferences.message_enabled
    WHEN 'reminder' THEN v_preferences.reminder_enabled
    WHEN 'system' THEN v_preferences.system_enabled
    ELSE true
  END;
  
  RETURN v_enabled;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. Update existing notifications to have default state
-- ============================================

UPDATE notifications 
SET state = CASE 
  WHEN read = true THEN 'read'
  ELSE 'unread'
END
WHERE state IS NULL;

-- ============================================
-- 6. Backfill notification preferences for existing users
-- ============================================

INSERT INTO notification_preferences (user_id)
SELECT id FROM users
ON CONFLICT (user_id) DO NOTHING;

-- Add comments
COMMENT ON TABLE notification_preferences IS 'User notification preferences and settings';
COMMENT ON COLUMN notifications.priority IS 'Notification priority level';
COMMENT ON COLUMN notifications.state IS 'Current notification state (unread/read/archived/snoozed)';
