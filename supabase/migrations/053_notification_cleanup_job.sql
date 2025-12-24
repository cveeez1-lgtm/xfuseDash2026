-- Auto cleanup old notifications
-- Migration: 053_notification_cleanup_job.sql

-- ============================================
-- 1. Create function to cleanup old notifications
-- ============================================

CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
DECLARE
  deleted_count INTEGER;
  archived_count INTEGER;
BEGIN
  -- Delete read notifications older than retention period (90 days)
  DELETE FROM notifications
  WHERE read = true
    AND state IN ('read', 'archived')
    AND created_at < NOW() - INTERVAL '90 days';

  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  -- Archive old unread notifications (older than 30 days)
  UPDATE notifications
  SET state = 'archived',
      read = true
  WHERE read = false
    AND state = 'unread'
    AND created_at < NOW() - INTERVAL '30 days'
    AND type NOT IN ('critical', 'system'); -- Don't auto-archive critical/system

  GET DIAGNOSTICS archived_count = ROW_COUNT;

  -- Log cleanup stats
  RAISE NOTICE 'Notification cleanup: deleted %, archived %', deleted_count, archived_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 2. Create function to handle snoozed notifications
-- ============================================

CREATE OR REPLACE FUNCTION unsnooze_notifications()
RETURNS void AS $$
DECLARE
  unsnoozed_count INTEGER;
BEGIN
  -- Update snoozed notifications that have reached their snooze_until time
  UPDATE notifications
  SET state = 'unread'
  WHERE state = 'snoozed'
    AND metadata->>'snooze_until' IS NOT NULL
    AND (metadata->>'snooze_until')::timestamptz <= NOW();

  GET DIAGNOSTICS unsnoozed_count = ROW_COUNT;

  -- Log unsnooze stats
  IF unsnoozed_count > 0 THEN
    RAISE NOTICE 'Unsnoozed % notifications', unsnoozed_count;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 3. Install pg_cron extension (if not already installed)
-- ============================================

-- Note: pg_cron needs to be enabled by Supabase admin
-- This is typically done via Supabase dashboard or support ticket
-- For local development, you may need to install it manually

-- Check if pg_cron is available
DO $extension_block$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_available_extensions
    WHERE name = 'pg_cron'
  ) THEN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
    RAISE NOTICE 'pg_cron extension installed successfully';
  ELSE
    RAISE NOTICE 'pg_cron extension not available - cleanup jobs must be run manually or via external scheduler';
  END IF;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Insufficient privileges to install pg_cron - please contact database admin';
  WHEN OTHERS THEN
    RAISE NOTICE 'Error installing pg_cron: %', SQLERRM;
END $extension_block$;

-- ============================================
-- 4. Schedule cleanup jobs (if pg_cron is available)
-- ============================================

DO $cron_block$
BEGIN
  -- Only create jobs if pg_cron is installed
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    -- Run cleanup daily at 2 AM
    PERFORM cron.schedule(
      'cleanup-old-notifications',
      '0 2 * * *', -- Daily at 2 AM
      'SELECT cleanup_old_notifications();'
    );

    -- Check snoozed notifications every 15 minutes
    PERFORM cron.schedule(
      'unsnooze-notifications',
      '*/15 * * * *', -- Every 15 minutes
      'SELECT unsnooze_notifications();'
    );

    RAISE NOTICE 'Cleanup jobs scheduled successfully';
  ELSE
    RAISE NOTICE 'pg_cron not available - jobs not scheduled';
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error scheduling jobs: %', SQLERRM;
END $cron_block$;

-- ============================================
-- 5. Alternative: Create manual cleanup endpoints
-- ============================================

-- For systems without pg_cron, create an API-callable function
CREATE OR REPLACE FUNCTION run_notification_maintenance()
RETURNS json AS $$
DECLARE
  result json;
BEGIN
  -- Run both cleanup operations
  PERFORM cleanup_old_notifications();
  PERFORM unsnooze_notifications();

  -- Return results
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'message', 'Notification maintenance completed successfully'
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 6. Add table to track cleanup history
-- ============================================

CREATE TABLE IF NOT EXISTS notification_cleanup_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cleanup_type TEXT NOT NULL CHECK (cleanup_type IN ('auto', 'manual')),
  deleted_count INTEGER DEFAULT 0,
  archived_count INTEGER DEFAULT 0,
  unsnoozed_count INTEGER DEFAULT 0,
  executed_at TIMESTAMPTZ DEFAULT NOW(),
  executed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  notes TEXT
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_notification_cleanup_logs_executed_at
ON notification_cleanup_logs(executed_at DESC);

-- Enable RLS
ALTER TABLE notification_cleanup_logs ENABLE ROW LEVEL SECURITY;

-- Only admins can view cleanup logs
CREATE POLICY "Admins can view cleanup logs"
  ON notification_cleanup_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE id = get_current_user_id()
      AND role = 'admin'
    )
  );

-- ============================================
-- 7. Enhanced cleanup function with logging
-- ============================================

CREATE OR REPLACE FUNCTION cleanup_old_notifications_with_logging(
  p_cleanup_type TEXT DEFAULT 'auto',
  p_executed_by UUID DEFAULT NULL
)
RETURNS json AS $$
DECLARE
  deleted_count INTEGER := 0;
  archived_count INTEGER := 0;
  unsnoozed_count INTEGER := 0;
  result json;
BEGIN
  -- Delete read notifications older than retention period (90 days)
  DELETE FROM notifications
  WHERE read = true
    AND state IN ('read', 'archived')
    AND created_at < NOW() - INTERVAL '90 days';
  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  -- Archive old unread notifications (older than 30 days)
  UPDATE notifications
  SET state = 'archived',
      read = true
  WHERE read = false
    AND state = 'unread'
    AND created_at < NOW() - INTERVAL '30 days'
    AND type NOT IN ('system');
  GET DIAGNOSTICS archived_count = ROW_COUNT;

  -- Unsnooze notifications
  UPDATE notifications
  SET state = 'unread'
  WHERE state = 'snoozed'
    AND metadata->>'snooze_until' IS NOT NULL
    AND (metadata->>'snooze_until')::timestamptz <= NOW();
  GET DIAGNOSTICS unsnoozed_count = ROW_COUNT;

  -- Log the cleanup
  INSERT INTO notification_cleanup_logs (
    cleanup_type,
    deleted_count,
    archived_count,
    unsnoozed_count,
    executed_by,
    notes
  ) VALUES (
    p_cleanup_type,
    deleted_count,
    archived_count,
    unsnoozed_count,
    p_executed_by,
    format('Cleanup completed: %s deleted, %s archived, %s unsnoozed',
           deleted_count, archived_count, unsnoozed_count)
  );

  -- Return results
  result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'deleted_count', deleted_count,
    'archived_count', archived_count,
    'unsnoozed_count', unsnoozed_count,
    'total_affected', deleted_count + archived_count + unsnoozed_count
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comments
COMMENT ON FUNCTION cleanup_old_notifications() IS 'Automatically cleans up old notifications based on retention policy';
COMMENT ON FUNCTION unsnooze_notifications() IS 'Restores snoozed notifications that have reached their snooze time';
COMMENT ON FUNCTION run_notification_maintenance() IS 'Runs all notification maintenance operations';
COMMENT ON FUNCTION cleanup_old_notifications_with_logging(TEXT, UUID) IS 'Cleanup with detailed logging for audit trail';
COMMENT ON TABLE notification_cleanup_logs IS 'Tracks notification cleanup operations for monitoring and audit';
