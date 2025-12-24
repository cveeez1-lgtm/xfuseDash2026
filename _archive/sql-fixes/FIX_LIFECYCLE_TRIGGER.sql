-- Fix: Lifecycle Stage Trigger Error
-- Run this in Supabase SQL Editor to fix the trigger

-- ========================================
-- حذف الـ Trigger والـ Function القديمة
-- ========================================

DROP TRIGGER IF EXISTS trigger_log_lifecycle_stage_change ON clients;
DROP FUNCTION IF EXISTS log_lifecycle_stage_change();

-- ========================================
-- إنشاء Function محسّنة
-- ========================================

CREATE OR REPLACE FUNCTION log_lifecycle_stage_change()
RETURNS TRIGGER AS $$
DECLARE
  v_user_name TEXT;
  v_user_id TEXT;
BEGIN
  -- الحصول على معلومات المستخدم الحالي
  SELECT name, uid::text INTO v_user_name, v_user_id
  FROM users
  WHERE uid = auth.uid()
  LIMIT 1;

  -- إذا تغيرت مرحلة العميل، سجل ذلك في activity_log
  IF (OLD.lifecycle_stage IS NULL AND NEW.lifecycle_stage IS NOT NULL)
     OR (OLD.lifecycle_stage IS NOT NULL AND OLD.lifecycle_stage != NEW.lifecycle_stage) THEN

    NEW.activity_log = COALESCE(NEW.activity_log, '[]'::jsonb) ||
      jsonb_build_object(
        'id', gen_random_uuid()::text,
        'action', 'lifecycle_stage_changed',
        'performedBy', COALESCE(v_user_id, 'system'),
        'performedByName', COALESCE(v_user_name, 'النظام'),
        'timestamp', NOW()::text,
        'details', 'تم تغيير مرحلة العميل من ' || COALESCE(OLD.lifecycle_stage, 'غير محدد') || ' إلى ' || COALESCE(NEW.lifecycle_stage, 'غير محدد'),
        'changes', jsonb_build_object(
          'old_stage', OLD.lifecycle_stage,
          'new_stage', NEW.lifecycle_stage,
          'rejection_reason', NEW.rejection_reason
        )
      );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- إنشاء Trigger جديد
-- ========================================

CREATE TRIGGER trigger_log_lifecycle_stage_change
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION log_lifecycle_stage_change();

-- ========================================
-- اختبار
-- ========================================

-- يمكنك اختبار التحديث الآن
SELECT 'Trigger updated successfully!' as status;
