-- Improve notification triggers performance and activate preferences check
-- Migration: 052_improve_notification_triggers_performance.sql

-- ============================================
-- 1. Update notify_new_client to use bulk insert and check preferences
-- ============================================

CREATE OR REPLACE FUNCTION notify_new_client()
RETURNS TRIGGER AS $$
DECLARE
  registered_by_name TEXT;
BEGIN
  -- Get the name of the user who registered the client
  SELECT name INTO registered_by_name
  FROM users
  WHERE id = NEW.registered_by;

  -- Send notification to assigned PR (if any) - with preference check
  IF NEW.assigned_to_pr IS NOT NULL
     AND should_send_notification(NEW.assigned_to_pr, 'new_client') THEN
    INSERT INTO notifications (
      type,
      title,
      message,
      recipient_id,
      recipient_role,
      read,
      created_at,
      related_entity_id,
      related_entity_type,
      action_url,
      sender_id,
      sender_name,
      priority,
      state
    ) VALUES (
      'new_client',
      'عميل جديد تم تعيينه لك',
      'تم تعيين العميل ' || NEW.name || ' (' || NEW.phone || ') لك من قبل ' || COALESCE(registered_by_name, 'النظام'),
      NEW.assigned_to_pr,
      'pr',
      false,
      NOW(),
      NEW.id,
      'client',
      '/clients/' || NEW.id,
      NEW.registered_by,
      registered_by_name,
      'normal',
      'unread'
    );
  END IF;

  -- Send notification to all admins and moderators - BULK INSERT with preference check
  INSERT INTO notifications (
    type,
    title,
    message,
    recipient_id,
    recipient_role,
    read,
    created_at,
    related_entity_id,
    related_entity_type,
    action_url,
    sender_id,
    sender_name,
    priority,
    state
  )
  SELECT
    'new_client',
    'عميل جديد تمت إضافته',
    'تمت إضافة العميل ' || NEW.name || ' (' || NEW.phone || ') من قبل ' || COALESCE(registered_by_name, 'النظام'),
    u.id,
    u.role,
    false,
    NOW(),
    NEW.id,
    'client',
    '/clients/' || NEW.id,
    NEW.registered_by,
    registered_by_name,
    'normal',
    'unread'
  FROM users u
  WHERE u.role IN ('admin', 'moderator', 'team_leader')
    AND u.active = true
    AND u.id != NEW.registered_by
    AND should_send_notification(u.id, 'new_client');

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 2. Update notify_client_assignment with preference check
-- ============================================

CREATE OR REPLACE FUNCTION notify_client_assignment()
RETURNS TRIGGER AS $$
DECLARE
  assigned_by_name TEXT;
BEGIN
  -- Only notify if PR assignment changed and is not null
  IF NEW.assigned_to_pr IS DISTINCT FROM OLD.assigned_to_pr
     AND NEW.assigned_to_pr IS NOT NULL
     AND should_send_notification(NEW.assigned_to_pr, 'task_assigned') THEN

    assigned_by_name := 'النظام';

    INSERT INTO notifications (
      type,
      title,
      message,
      recipient_id,
      recipient_role,
      read,
      created_at,
      related_entity_id,
      related_entity_type,
      action_url,
      sender_name,
      priority,
      state
    ) VALUES (
      'task_assigned',
      'تم تعيين عميل جديد لك',
      'تم تعيين العميل ' || NEW.name || ' (' || NEW.phone || ') لك',
      NEW.assigned_to_pr,
      'pr',
      false,
      NOW(),
      NEW.id,
      'client',
      '/clients/' || NEW.id,
      assigned_by_name,
      'high',
      'unread'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 3. Update notify_status_change with bulk insert and preference check
-- ============================================

CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
DECLARE
  status_label TEXT;
  notify_priority TEXT;
BEGIN
  -- Only notify if transfer_status changed
  IF NEW.transfer_status IS DISTINCT FROM OLD.transfer_status THEN

    -- Get status label in Arabic and priority
    status_label := CASE NEW.transfer_status
      WHEN 'active' THEN 'نشط'
      WHEN 'bad_client' THEN 'عميل سيء'
      WHEN 'approved' THEN 'معتمد'
      WHEN 'converted' THEN 'محول'
      ELSE NEW.transfer_status
    END;

    notify_priority := CASE NEW.transfer_status
      WHEN 'approved' THEN 'high'
      WHEN 'converted' THEN 'high'
      WHEN 'bad_client' THEN 'normal'
      ELSE 'normal'
    END;

    -- Notify assigned PR
    IF NEW.assigned_to_pr IS NOT NULL
       AND should_send_notification(NEW.assigned_to_pr, 'status_update') THEN
      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        recipient_role,
        read,
        created_at,
        related_entity_id,
        related_entity_type,
        action_url,
        priority,
        state
      ) VALUES (
        'status_update',
        'تحديث حالة العميل',
        'تم تحديث حالة العميل ' || NEW.name || ' إلى: ' || status_label,
        NEW.assigned_to_pr,
        'pr',
        false,
        NOW(),
        NEW.id,
        'client',
        '/clients/' || NEW.id,
        notify_priority,
        'unread'
      );
    END IF;

    -- Notify admins and moderators - BULK INSERT
    IF NEW.transfer_status IN ('approved', 'converted') THEN
      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        recipient_role,
        read,
        created_at,
        related_entity_id,
        related_entity_type,
        action_url,
        priority,
        state
      )
      SELECT
        'status_update',
        'تحديث حالة العميل',
        'تم تحديث حالة العميل ' || NEW.name || ' إلى: ' || status_label,
        u.id,
        u.role,
        false,
        NOW(),
        NEW.id,
        'client',
        '/clients/' || NEW.id,
        notify_priority,
        'unread'
      FROM users u
      WHERE u.role IN ('admin', 'moderator', 'team_leader')
        AND u.active = true
        AND should_send_notification(u.id, 'status_update');
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 4. Update notify_service_request with bulk insert and preference check
-- ============================================

CREATE OR REPLACE FUNCTION notify_service_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if service_requests changed
  IF NEW.service_requests IS DISTINCT FROM OLD.service_requests THEN

    -- Notify Market Researcher if marketResearch was enabled - BULK INSERT
    IF (NEW.service_requests->>'marketResearch')::boolean = true
       AND COALESCE((OLD.service_requests->>'marketResearch')::boolean, false) = false THEN

      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        recipient_role,
        read,
        created_at,
        related_entity_id,
        related_entity_type,
        action_url,
        priority,
        state
      )
      SELECT
        'task_assigned',
        'مهمة بحث سوق جديدة',
        'تم طلب بحث سوق للعميل: ' || NEW.name,
        u.id,
        'market_researcher',
        false,
        NOW(),
        NEW.id,
        'client',
        '/clients/' || NEW.id,
        'normal',
        'unread'
      FROM users u
      WHERE u.role = 'market_researcher'
        AND u.active = true
        AND should_send_notification(u.id, 'task_assigned');
    END IF;

    -- Notify Creative if creative was enabled
    IF (NEW.service_requests->>'creative')::boolean = true
       AND COALESCE((OLD.service_requests->>'creative')::boolean, false) = false THEN

      -- Notify assigned creative
      IF NEW.assigned_creative IS NOT NULL
         AND should_send_notification(NEW.assigned_creative, 'task_assigned') THEN
        INSERT INTO notifications (
          type,
          title,
          message,
          recipient_id,
          recipient_role,
          read,
          created_at,
          related_entity_id,
          related_entity_type,
          action_url,
          priority,
          state
        ) VALUES (
          'task_assigned',
          'مهمة إبداعية جديدة',
          'تم طلب محتوى إبداعي للعميل: ' || NEW.name,
          NEW.assigned_creative,
          'creative',
          false,
          NOW(),
          NEW.id,
          'client',
          '/clients/' || NEW.id,
          'normal',
          'unread'
        );
      ELSE
        -- BULK INSERT for all creatives
        INSERT INTO notifications (
          type,
          title,
          message,
          recipient_id,
          recipient_role,
          read,
          created_at,
          related_entity_id,
          related_entity_type,
          action_url,
          priority,
          state
        )
        SELECT
          'task_assigned',
          'مهمة إبداعية جديدة',
          'تم طلب محتوى إبداعي للعميل: ' || NEW.name,
          u.id,
          u.role,
          false,
          NOW(),
          NEW.id,
          'client',
          '/clients/' || NEW.id,
          'normal',
          'unread'
        FROM users u
        WHERE u.role IN ('creative', 'designer')
          AND u.active = true
          AND should_send_notification(u.id, 'task_assigned');
      END IF;
    END IF;

    -- Notify Content Writer if content was enabled - BULK INSERT
    IF (NEW.service_requests->>'content')::boolean = true
       AND COALESCE((OLD.service_requests->>'content')::boolean, false) = false THEN

      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        recipient_role,
        read,
        created_at,
        related_entity_id,
        related_entity_type,
        action_url,
        priority,
        state
      )
      SELECT
        'task_assigned',
        'مهمة كتابة محتوى جديدة',
        'تم طلب كتابة محتوى للعميل: ' || NEW.name,
        u.id,
        'content',
        false,
        NOW(),
        NEW.id,
        'client',
        '/clients/' || NEW.id,
        'normal',
        'unread'
      FROM users u
      WHERE u.role = 'content'
        AND u.active = true
        AND should_send_notification(u.id, 'task_assigned');
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 5. Recreate triggers to use the updated functions
-- ============================================

DROP TRIGGER IF EXISTS trigger_notify_new_client ON clients;
CREATE TRIGGER trigger_notify_new_client
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_client();

DROP TRIGGER IF EXISTS trigger_notify_client_assignment ON clients;
CREATE TRIGGER trigger_notify_client_assignment
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_client_assignment();

DROP TRIGGER IF EXISTS trigger_notify_status_change ON clients;
CREATE TRIGGER trigger_notify_status_change
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_status_change();

DROP TRIGGER IF EXISTS trigger_notify_service_request ON clients;
CREATE TRIGGER trigger_notify_service_request
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_service_request();

-- ============================================
-- 6. Add indexes for better performance
-- ============================================

-- Index for filtering by role and active status
CREATE INDEX IF NOT EXISTS idx_users_role_active
ON users(role, active)
WHERE active = true;

-- Composite index for notifications queries
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_created
ON notifications(recipient_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_read_created
ON notifications(recipient_id, read, created_at DESC);

-- Add comments
COMMENT ON FUNCTION notify_new_client() IS 'Improved version with bulk insert and preference checking';
COMMENT ON FUNCTION notify_client_assignment() IS 'Improved version with preference checking';
COMMENT ON FUNCTION notify_status_change() IS 'Improved version with bulk insert and preference checking';
COMMENT ON FUNCTION notify_service_request() IS 'Improved version with bulk insert and preference checking';
