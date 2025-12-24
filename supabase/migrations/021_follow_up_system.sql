-- XFuse Marketing Management System
-- Migration: 021_follow_up_system.sql
-- Created: 2025-11-15
-- Description: إنشاء قسم المتابعة الكامل مع الجداول والحقول المطلوبة

-- ========================================
-- 1. إضافة حقول المتابعة لجدول العملاء
-- ========================================

ALTER TABLE clients
ADD COLUMN IF NOT EXISTS follow_up_status TEXT CHECK (
  follow_up_status IN ('new', 'in_progress', 'accepted', 'rejected', 'angry', 'has_issue')
) DEFAULT 'new',
ADD COLUMN IF NOT EXISTS follow_up_priority TEXT CHECK (
  follow_up_priority IN ('low', 'medium', 'high', 'vip')
) DEFAULT 'medium',
ADD COLUMN IF NOT EXISTS follow_up_owner_id UUID REFERENCES users(id),
ADD COLUMN IF NOT EXISTS first_contact_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_follow_up_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS next_follow_up_at TIMESTAMPTZ;

-- إنشاء فهارس لتحسين الأداء
CREATE INDEX IF NOT EXISTS idx_clients_follow_up_status ON clients(follow_up_status);
CREATE INDEX IF NOT EXISTS idx_clients_follow_up_owner ON clients(follow_up_owner_id);
CREATE INDEX IF NOT EXISTS idx_clients_next_follow_up ON clients(next_follow_up_at);

-- ========================================
-- 2. جدول مواعيد المتابعة (Follow-up Events)
-- ========================================

CREATE TABLE IF NOT EXISTS follow_up_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  assigned_to_id UUID NOT NULL REFERENCES users(id),

  -- معلومات الموعد
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK (
    status IN ('scheduled', 'completed', 'canceled', 'no_show', 'rescheduled')
  ) DEFAULT 'scheduled',

  -- نوع التواصل
  contact_type TEXT NOT NULL CHECK (
    contact_type IN ('phone', 'onsite_meeting', 'online_meeting', 'other')
  ),

  -- التوقيت
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  is_all_day BOOLEAN DEFAULT false,

  -- التفاصيل
  location TEXT,
  meeting_link TEXT,
  requirements JSONB DEFAULT '[]'::jsonb, -- قائمة بالمتطلبات

  -- التذكير
  reminder_before_minutes INTEGER, -- 15, 30, 60, 1440 (يوم)

  -- لقطة من حالة العميل وقت إنشاء الموعد
  follow_up_status_snapshot TEXT,

  -- النتيجة بعد الموعد
  outcome TEXT CHECK (
    outcome IN ('interested', 'not_interested', 'need_thinking', 'need_proposal', 'closed_won', 'closed_lost')
  ),
  outcome_notes TEXT,

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- إنشاء فهارس للأداء
CREATE INDEX IF NOT EXISTS idx_follow_up_events_client ON follow_up_events(client_id);
CREATE INDEX IF NOT EXISTS idx_follow_up_events_assigned_to ON follow_up_events(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_follow_up_events_start_at ON follow_up_events(start_at);
CREATE INDEX IF NOT EXISTS idx_follow_up_events_status ON follow_up_events(status);
CREATE INDEX IF NOT EXISTS idx_follow_up_events_date_range ON follow_up_events(start_at, end_at);

-- ========================================
-- 3. جدول تاريخ تغيّر حالة العميل (Status History)
-- ========================================

CREATE TABLE IF NOT EXISTS client_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  changed_by_id UUID NOT NULL REFERENCES users(id),
  reason TEXT,
  changed_at TIMESTAMPTZ DEFAULT NOW()
);

-- إنشاء فهرس
CREATE INDEX IF NOT EXISTS idx_client_status_history_client ON client_status_history(client_id);
CREATE INDEX IF NOT EXISTS idx_client_status_history_date ON client_status_history(changed_at DESC);

-- ========================================
-- 4. Trigger لتسجيل تغيير الحالة تلقائياً
-- ========================================

CREATE OR REPLACE FUNCTION log_client_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- إذا تغيرت حالة المتابعة
  IF (OLD.follow_up_status IS DISTINCT FROM NEW.follow_up_status) THEN
    INSERT INTO client_status_history (
      client_id,
      old_status,
      new_status,
      changed_by_id
    ) VALUES (
      NEW.id,
      OLD.follow_up_status,
      NEW.follow_up_status,
      auth.uid()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_log_client_status_change ON clients;
CREATE TRIGGER trigger_log_client_status_change
  AFTER UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION log_client_status_change();

-- ========================================
-- 5. Trigger لتحديث updated_at تلقائياً
-- ========================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_follow_up_events_updated_at ON follow_up_events;
CREATE TRIGGER update_follow_up_events_updated_at
  BEFORE UPDATE ON follow_up_events
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- 6. Function للحصول على المواعيد المتأخرة
-- ========================================

CREATE OR REPLACE FUNCTION get_overdue_events()
RETURNS TABLE (
  event_id UUID,
  client_id UUID,
  client_name TEXT,
  assigned_to_id UUID,
  start_at TIMESTAMPTZ,
  title TEXT,
  contact_type TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id as event_id,
    e.client_id,
    c.name as client_name,
    e.assigned_to_id,
    e.start_at,
    e.title,
    e.contact_type
  FROM follow_up_events e
  INNER JOIN clients c ON e.client_id = c.id
  WHERE e.status = 'scheduled'
    AND e.start_at < NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- 7. Function للحصول على Timeline العميل
-- ========================================

CREATE OR REPLACE FUNCTION get_client_timeline(p_client_id UUID)
RETURNS TABLE (
  id UUID,
  event_type TEXT,
  title TEXT,
  description TEXT,
  happened_at TIMESTAMPTZ,
  user_id UUID,
  user_name TEXT,
  metadata JSONB
) AS $$
BEGIN
  RETURN QUERY
  -- مواعيد المتابعة
  SELECT
    e.id,
    'event'::TEXT as event_type,
    e.title,
    e.description,
    e.start_at as happened_at,
    e.assigned_to_id as user_id,
    u.name as user_name,
    jsonb_build_object(
      'contact_type', e.contact_type,
      'status', e.status,
      'outcome', e.outcome,
      'outcome_notes', e.outcome_notes
    ) as metadata
  FROM follow_up_events e
  LEFT JOIN users u ON e.assigned_to_id = u.id
  WHERE e.client_id = p_client_id

  UNION ALL

  -- تغييرات الحالة
  SELECT
    h.id,
    'status_change'::TEXT as event_type,
    CONCAT('تغيير الحالة من "', h.old_status, '" إلى "', h.new_status, '"') as title,
    h.reason as description,
    h.changed_at as happened_at,
    h.changed_by_id as user_id,
    u.name as user_name,
    jsonb_build_object(
      'old_status', h.old_status,
      'new_status', h.new_status
    ) as metadata
  FROM client_status_history h
  LEFT JOIN users u ON h.changed_by_id = u.id
  WHERE h.client_id = p_client_id

  ORDER BY happened_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- 8. إحصائيات لوحة تحكم المدير
-- ========================================

CREATE OR REPLACE FUNCTION get_follow_up_stats(
  p_start_date TIMESTAMPTZ DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMPTZ DEFAULT NOW()
)
RETURNS TABLE (
  total_events INTEGER,
  scheduled_events INTEGER,
  completed_events INTEGER,
  canceled_events INTEGER,
  overdue_events INTEGER,
  conversion_rate NUMERIC,
  total_clients INTEGER,
  new_clients INTEGER,
  accepted_clients INTEGER,
  rejected_clients INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    -- إحصائيات المواعيد
    COUNT(*)::INTEGER as total_events,
    COUNT(*) FILTER (WHERE status = 'scheduled')::INTEGER as scheduled_events,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER as completed_events,
    COUNT(*) FILTER (WHERE status = 'canceled')::INTEGER as canceled_events,
    COUNT(*) FILTER (WHERE status = 'scheduled' AND start_at < NOW())::INTEGER as overdue_events,

    -- معدل التحويل
    CASE
      WHEN COUNT(*) FILTER (WHERE outcome IN ('interested', 'need_thinking', 'need_proposal', 'closed_won')) > 0
      THEN ROUND(
        (COUNT(*) FILTER (WHERE outcome = 'closed_won')::NUMERIC /
         COUNT(*) FILTER (WHERE outcome IN ('interested', 'need_thinking', 'need_proposal', 'closed_won'))::NUMERIC) * 100,
        2
      )
      ELSE 0
    END as conversion_rate,

    -- إحصائيات العملاء
    (SELECT COUNT(*)::INTEGER FROM clients WHERE created_at BETWEEN p_start_date AND p_end_date) as total_clients,
    (SELECT COUNT(*)::INTEGER FROM clients WHERE follow_up_status = 'new' AND created_at BETWEEN p_start_date AND p_end_date) as new_clients,
    (SELECT COUNT(*)::INTEGER FROM clients WHERE follow_up_status = 'accepted' AND created_at BETWEEN p_start_date AND p_end_date) as accepted_clients,
    (SELECT COUNT(*)::INTEGER FROM clients WHERE follow_up_status = 'rejected' AND created_at BETWEEN p_start_date AND p_end_date) as rejected_clients
  FROM follow_up_events
  WHERE created_at BETWEEN p_start_date AND p_end_date;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- تعليقات على الجداول والأعمدة
-- ========================================

COMMENT ON TABLE follow_up_events IS 'جدول مواعيد المتابعة - يحتوي على كل المكالمات والمقابلات والاجتماعات مع العملاء';
COMMENT ON TABLE client_status_history IS 'سجل تغييرات حالة المتابعة للعملاء';

COMMENT ON COLUMN clients.follow_up_status IS 'حالة المتابعة: new, in_progress, accepted, rejected, angry, has_issue';
COMMENT ON COLUMN clients.follow_up_priority IS 'أولوية المتابعة: low, medium, high, vip';
COMMENT ON COLUMN clients.follow_up_owner_id IS 'المسؤول عن متابعة هذا العميل';
COMMENT ON COLUMN clients.first_contact_at IS 'تاريخ أول تواصل مع العميل';
COMMENT ON COLUMN clients.last_follow_up_at IS 'آخر وقت تمت فيه متابعة فعلية';
COMMENT ON COLUMN clients.next_follow_up_at IS 'أقرب موعد متابعة قادم';
