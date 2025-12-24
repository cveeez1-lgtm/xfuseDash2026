-- ========================================
-- FINAL FIX: حل نهائي لمشكلة Trigger
-- ========================================
-- انسخ هذا الكود بالكامل والصقه في Supabase SQL Editor

-- 1️⃣ حذف Trigger القديم تماماً
DROP TRIGGER IF EXISTS trigger_log_lifecycle_stage_change ON clients CASCADE;

-- 2️⃣ حذف Function القديمة تماماً
DROP FUNCTION IF EXISTS log_lifecycle_stage_change() CASCADE;

-- 3️⃣ إنشاء Function جديدة محسّنة (بدون IS DISTINCT FROM)
CREATE OR REPLACE FUNCTION log_lifecycle_stage_change()
RETURNS TRIGGER AS $$
DECLARE
  v_user_name TEXT;
  v_user_id TEXT;
BEGIN
  -- الحصول على معلومات المستخدم الحالي
  SELECT name, id::text INTO v_user_name, v_user_id
  FROM users
  WHERE uid = auth.uid()
  LIMIT 1;

  -- فحص صريح للتغيير (بدون IS DISTINCT FROM)
  IF (OLD.lifecycle_stage IS NULL AND NEW.lifecycle_stage IS NOT NULL)
     OR (OLD.lifecycle_stage IS NOT NULL AND NEW.lifecycle_stage IS NOT NULL AND OLD.lifecycle_stage::text != NEW.lifecycle_stage::text) THEN

    -- إضافة السجل إلى activity_log
    NEW.activity_log = COALESCE(NEW.activity_log, '[]'::jsonb) ||
      jsonb_build_object(
        'id', gen_random_uuid()::text,
        'action', 'lifecycle_stage_changed',
        'performedBy', COALESCE(v_user_id, auth.uid()::text, 'system'),
        'performedByName', COALESCE(v_user_name, 'النظام'),
        'timestamp', NOW()::text,
        'details', 'تم تغيير مرحلة العميل من ' ||
                   COALESCE(OLD.lifecycle_stage, 'غير محدد') ||
                   ' إلى ' ||
                   COALESCE(NEW.lifecycle_stage, 'غير محدد'),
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

-- 4️⃣ إنشاء Trigger جديد (بدون WHEN clause)
CREATE TRIGGER trigger_log_lifecycle_stage_change
  BEFORE UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION log_lifecycle_stage_change();

-- 5️⃣ التحقق من نجاح التنفيذ
SELECT
  'Trigger created successfully!' as status,
  tgname as trigger_name,
  tgrelid::regclass as table_name
FROM pg_trigger
WHERE tgname = 'trigger_log_lifecycle_stage_change';

-- ========================================
-- ✅ تم الإصلاح!
-- ========================================
