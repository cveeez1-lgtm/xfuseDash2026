-- PostgreSQL Functions & Triggers for Auto Notifications
-- XFuse Marketing Management System

-- ============================================
-- Function: Send notification when new client is added
-- ============================================
CREATE OR REPLACE FUNCTION notify_new_client()
RETURNS TRIGGER AS $$
DECLARE
  pr_user RECORD;
  admin_user RECORD;
  registered_by_name TEXT;
BEGIN
  -- Get the name of the user who registered the client
  SELECT name INTO registered_by_name
  FROM users
  WHERE id = NEW.registered_by;

  -- Send notification to assigned PR (if any)
  IF NEW.assigned_to_pr IS NOT NULL THEN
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
      sender_name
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
      registered_by_name
    );
  END IF;

  -- Send notification to all admins and moderators
  FOR admin_user IN
    SELECT id, role FROM users
    WHERE role IN ('admin', 'moderator', 'team_leader')
    AND active = true
    AND id != NEW.registered_by  -- Don't notify the person who added the client
  LOOP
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
      sender_name
    ) VALUES (
      'new_client',
      'عميل جديد تمت إضافته',
      'تمت إضافة العميل ' || NEW.name || ' (' || NEW.phone || ') من قبل ' || COALESCE(registered_by_name, 'النظام'),
      admin_user.id,
      admin_user.role,
      false,
      NOW(),
      NEW.id,
      'client',
      '/clients/' || NEW.id,
      NEW.registered_by,
      registered_by_name
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new clients
DROP TRIGGER IF EXISTS trigger_notify_new_client ON clients;
CREATE TRIGGER trigger_notify_new_client
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_client();

-- ============================================
-- Function: Notify when client is assigned to PR
-- ============================================
CREATE OR REPLACE FUNCTION notify_client_assignment()
RETURNS TRIGGER AS $$
DECLARE
  assigned_by_name TEXT;
BEGIN
  -- Only notify if PR assignment changed and is not null
  IF NEW.assigned_to_pr IS DISTINCT FROM OLD.assigned_to_pr
     AND NEW.assigned_to_pr IS NOT NULL THEN

    -- Get the name of the user who made the assignment (if available)
    -- For now, we'll use 'النظام' as we don't track who made the change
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
      sender_name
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
      assigned_by_name
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for client assignment
DROP TRIGGER IF EXISTS trigger_notify_client_assignment ON clients;
CREATE TRIGGER trigger_notify_client_assignment
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_client_assignment();

-- ============================================
-- Function: Notify when transfer status changes
-- ============================================
CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS TRIGGER AS $$
DECLARE
  admin_user RECORD;
  status_label TEXT;
BEGIN
  -- Only notify if transfer_status changed
  IF NEW.transfer_status IS DISTINCT FROM OLD.transfer_status THEN

    -- Get status label in Arabic
    status_label := CASE NEW.transfer_status
      WHEN 'active' THEN 'نشط'
      WHEN 'bad_client' THEN 'عميل سيء'
      WHEN 'approved' THEN 'معتمد'
      WHEN 'converted' THEN 'محول'
      ELSE NEW.transfer_status
    END;

    -- Notify assigned PR
    IF NEW.assigned_to_pr IS NOT NULL THEN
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
        action_url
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
        '/clients/' || NEW.id
      );
    END IF;

    -- Notify admins and moderators (especially important for 'approved' status)
    IF NEW.transfer_status IN ('approved', 'converted') THEN
      FOR admin_user IN
        SELECT id, role FROM users
        WHERE role IN ('admin', 'moderator', 'team_leader')
        AND active = true
      LOOP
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
          action_url
        ) VALUES (
          'status_update',
          'تحديث حالة العميل',
          'تم تحديث حالة العميل ' || NEW.name || ' إلى: ' || status_label,
          admin_user.id,
          admin_user.role,
          false,
          NOW(),
          NEW.id,
          'client',
          '/clients/' || NEW.id
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for status changes
DROP TRIGGER IF EXISTS trigger_notify_status_change ON clients;
CREATE TRIGGER trigger_notify_status_change
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_status_change();

-- ============================================
-- Function: Notify when service request is enabled
-- ============================================
CREATE OR REPLACE FUNCTION notify_service_request()
RETURNS TRIGGER AS $$
DECLARE
  researcher_user RECORD;
  creative_user RECORD;
  content_user RECORD;
  service_name TEXT;
  target_role TEXT;
BEGIN
  -- Check if service_requests changed
  IF NEW.service_requests IS DISTINCT FROM OLD.service_requests THEN

    -- Notify Market Researcher if marketResearch was enabled
    IF (NEW.service_requests->>'marketResearch')::boolean = true
       AND COALESCE((OLD.service_requests->>'marketResearch')::boolean, false) = false THEN

      FOR researcher_user IN
        SELECT id FROM users
        WHERE role = 'market_researcher' AND active = true
      LOOP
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
          action_url
        ) VALUES (
          'task_assigned',
          'مهمة بحث سوق جديدة',
          'تم طلب بحث سوق للعميل: ' || NEW.name,
          researcher_user.id,
          'market_researcher',
          false,
          NOW(),
          NEW.id,
          'client',
          '/clients/' || NEW.id
        );
      END LOOP;
    END IF;

    -- Notify Creative if creative was enabled
    IF (NEW.service_requests->>'creative')::boolean = true
       AND COALESCE((OLD.service_requests->>'creative')::boolean, false) = false THEN

      -- Notify assigned creative or all creatives
      IF NEW.assigned_creative IS NOT NULL THEN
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
          action_url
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
          '/clients/' || NEW.id
        );
      ELSE
        FOR creative_user IN
          SELECT id FROM users
          WHERE role IN ('creative', 'designer') AND active = true
        LOOP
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
            action_url
          ) VALUES (
            'task_assigned',
            'مهمة إبداعية جديدة',
            'تم طلب محتوى إبداعي للعميل: ' || NEW.name,
            creative_user.id,
            creative_user.role,
            false,
            NOW(),
            NEW.id,
            'client',
            '/clients/' || NEW.id
          );
        END LOOP;
      END IF;
    END IF;

    -- Notify Content Writer if content was enabled
    IF (NEW.service_requests->>'content')::boolean = true
       AND COALESCE((OLD.service_requests->>'content')::boolean, false) = false THEN

      FOR content_user IN
        SELECT id FROM users
        WHERE role = 'content' AND active = true
      LOOP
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
          action_url
        ) VALUES (
          'task_assigned',
          'مهمة كتابة محتوى جديدة',
          'تم طلب كتابة محتوى للعميل: ' || NEW.name,
          content_user.id,
          'content',
          false,
          NOW(),
          NEW.id,
          'client',
          '/clients/' || NEW.id
        );
      END LOOP;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for service requests
DROP TRIGGER IF EXISTS trigger_notify_service_request ON clients;
CREATE TRIGGER trigger_notify_service_request
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION notify_service_request();

-- ============================================
-- Test the triggers (optional - comment out in production)
-- ============================================
-- To test, insert a client and observe notifications table:
-- INSERT INTO clients (name, phone, registered_by)
-- VALUES ('Test Client', '01234567890', (SELECT id FROM users WHERE role='admin' LIMIT 1));
