-- XFuse Marketing Management System
-- Migration: 022_follow_up_rls_policies.sql
-- Created: 2025-11-15
-- Description: سياسات RLS لقسم المتابعة

-- ========================================
-- تفعيل RLS على الجداول الجديدة
-- ========================================

ALTER TABLE follow_up_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_status_history ENABLE ROW LEVEL SECURITY;

-- ========================================
-- Policies لجدول follow_up_events
-- ========================================

-- سياسة القراءة: يمكن للمدير والمودريتور وفريق المتابعة (PR) رؤية كل المواعيد
-- الأعضاء الآخرون يرون فقط مواعيدهم
DROP POLICY IF EXISTS "follow_up_events_select_policy" ON follow_up_events;
CREATE POLICY "follow_up_events_select_policy"
ON follow_up_events FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND (
      -- المدير والمودريتور وفريق المتابعة يرون كل شيء
      users.role IN ('admin', 'moderator', 'pr')
      -- أو الموعد مُعيّن للمستخدم الحالي
      OR follow_up_events.assigned_to_id = users.id
    )
  )
);

-- سياسة الإضافة: المدير والمودريتور وفريق المتابعة فقط
DROP POLICY IF EXISTS "follow_up_events_insert_policy" ON follow_up_events;
CREATE POLICY "follow_up_events_insert_policy"
ON follow_up_events FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND users.role IN ('admin', 'moderator', 'pr')
  )
);

-- سياسة التحديث: المدير والمودريتور وفريق المتابعة، أو المعيّن له الموعد
DROP POLICY IF EXISTS "follow_up_events_update_policy" ON follow_up_events;
CREATE POLICY "follow_up_events_update_policy"
ON follow_up_events FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND (
      users.role IN ('admin', 'moderator', 'pr')
      OR follow_up_events.assigned_to_id = users.id
    )
  )
);

-- سياسة الحذف: المدير والمودريتور فقط
DROP POLICY IF EXISTS "follow_up_events_delete_policy" ON follow_up_events;
CREATE POLICY "follow_up_events_delete_policy"
ON follow_up_events FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND users.role IN ('admin', 'moderator')
  )
);

-- ========================================
-- Policies لجدول client_status_history
-- ========================================

-- سياسة القراءة: المدير والمودريتور وفريق المتابعة
DROP POLICY IF EXISTS "client_status_history_select_policy" ON client_status_history;
CREATE POLICY "client_status_history_select_policy"
ON client_status_history FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND users.role IN ('admin', 'moderator', 'pr')
  )
);

-- سياسة الإضافة: تتم تلقائياً عبر trigger، لكن نحتاج السياسة للـ service role
DROP POLICY IF EXISTS "client_status_history_insert_policy" ON client_status_history;
CREATE POLICY "client_status_history_insert_policy"
ON client_status_history FOR INSERT
WITH CHECK (true); -- السماح بالإدراج من الـ trigger

-- عدم السماح بالتحديث أو الحذف (سجل تاريخي فقط)
DROP POLICY IF EXISTS "client_status_history_update_policy" ON client_status_history;
CREATE POLICY "client_status_history_update_policy"
ON client_status_history FOR UPDATE
USING (false);

DROP POLICY IF EXISTS "client_status_history_delete_policy" ON client_status_history;
CREATE POLICY "client_status_history_delete_policy"
ON client_status_history FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND users.role = 'admin'
  )
);

-- ========================================
-- تحديث سياسات جدول clients للسماح بتحديث حقول المتابعة
-- ========================================

-- إضافة سياسة تحديث للمدير والمودريتور وفريق المتابعة
DROP POLICY IF EXISTS "clients_update_follow_up_policy" ON clients;
CREATE POLICY "clients_update_follow_up_policy"
ON clients FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.uid::text = (auth.uid())::text
    AND users.role IN ('admin', 'moderator', 'pr')
  )
);

-- ========================================
-- Grant permissions للـ Functions
-- ========================================

GRANT EXECUTE ON FUNCTION get_overdue_events() TO authenticated;
GRANT EXECUTE ON FUNCTION get_client_timeline(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_follow_up_stats(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- ========================================
-- تعليقات
-- ========================================

COMMENT ON POLICY "follow_up_events_select_policy" ON follow_up_events IS
'المدير والمودريتور وفريق PR يرون كل المواعيد، الآخرون يرون مواعيدهم فقط';

COMMENT ON POLICY "client_status_history_select_policy" ON client_status_history IS
'فقط المدير والمودريتور وفريق PR يمكنهم رؤية تاريخ تغييرات الحالة';
