-- Migration: Add Lifecycle Stage and Follow-up Fields
-- Created: 2024-11-20
-- Description: إضافة حقول لإدارة دورة حياة العميل ونظام المتابعة المتقدم

-- ========================================
-- إضافة الحقول الجديدة
-- ========================================

-- 1. إضافة حقل lifecycle_stage (مرحلة دورة حياة العميل)
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS lifecycle_stage TEXT
  CHECK (lifecycle_stage IN ('lead', 'follow_up', 'consultation', 'subscribed', 'rejected'))
  DEFAULT 'lead';

-- 2. إضافة حقل rejection_reason (سبب الرفض - إلزامي عند rejected)
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 3. إضافة حقل next_follow_up_date (تاريخ المتابعة القادمة)
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS next_follow_up_date TIMESTAMPTZ;

-- 4. إضافة حقل last_follow_up_at (آخر تفاعل مع العميل)
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS last_follow_up_at TIMESTAMPTZ;

-- ========================================
-- إنشاء Indexes للأداء
-- ========================================

CREATE INDEX IF NOT EXISTS idx_clients_lifecycle_stage ON clients(lifecycle_stage);
CREATE INDEX IF NOT EXISTS idx_clients_next_follow_up_date ON clients(next_follow_up_date);
CREATE INDEX IF NOT EXISTS idx_clients_last_follow_up_at ON clients(last_follow_up_at);

-- ========================================
-- تحديث البيانات الموجودة
-- ========================================

-- تعيين lifecycle_stage الافتراضي للعملاء الموجودين بناءً على transfer_status
UPDATE clients
SET lifecycle_stage = CASE
  WHEN transfer_status = 'converted' THEN 'subscribed'
  WHEN transfer_status = 'bad_client' THEN 'rejected'
  WHEN transfer_status = 'approved' THEN 'follow_up'
  ELSE 'lead'
END
WHERE lifecycle_stage IS NULL;

-- ========================================
-- إضافة تعليقات توضيحية
-- ========================================

COMMENT ON COLUMN clients.lifecycle_stage IS 'مرحلة دورة حياة العميل: lead (عميل محتمل), follow_up (قيد المتابعة), consultation (استشاري), subscribed (مشترك), rejected (مرفوض)';
COMMENT ON COLUMN clients.rejection_reason IS 'سبب رفض العميل - إلزامي عندما lifecycle_stage = rejected';
COMMENT ON COLUMN clients.next_follow_up_date IS 'تاريخ ووقت المتابعة القادمة المخططة';
COMMENT ON COLUMN clients.last_follow_up_at IS 'تاريخ ووقت آخر تفاعل تم تسجيله مع العميل';

-- ========================================
-- Function لتسجيل تغييرات lifecycle_stage في activity_log
-- ========================================

CREATE OR REPLACE FUNCTION log_lifecycle_stage_change()
RETURNS TRIGGER AS $$
DECLARE
  v_user_name TEXT;
BEGIN
  -- الحصول على اسم المستخدم الحالي
  SELECT name INTO v_user_name
  FROM users
  WHERE uid = auth.uid()
  LIMIT 1;

  -- إذا تغيرت مرحلة العميل، سجل ذلك في activity_log
  IF OLD.lifecycle_stage IS DISTINCT FROM NEW.lifecycle_stage THEN
    NEW.activity_log = COALESCE(NEW.activity_log, '[]'::jsonb) ||
      jsonb_build_object(
        'id', gen_random_uuid()::text,
        'action', 'lifecycle_stage_changed',
        'performedBy', auth.uid()::text,
        'performedByName', COALESCE(v_user_name, 'النظام'),
        'timestamp', NOW()::text,
        'details', 'تم تغيير مرحلة العميل من ' || COALESCE(OLD.lifecycle_stage, 'غير محدد') || ' إلى ' || NEW.lifecycle_stage,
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
-- Trigger لتفعيل الـ Function
-- ========================================

DROP TRIGGER IF EXISTS trigger_log_lifecycle_stage_change ON clients;

CREATE TRIGGER trigger_log_lifecycle_stage_change
  BEFORE UPDATE ON clients
  FOR EACH ROW
  WHEN (OLD.lifecycle_stage IS DISTINCT FROM NEW.lifecycle_stage)
  EXECUTE FUNCTION log_lifecycle_stage_change();

-- ========================================
-- RLS Policies (إذا احتاج الأمر)
-- ========================================

-- السماح بتحديث lifecycle_stage للأدوار المصرح لها فقط
-- (admin, moderator, pr)
-- يتم التحكم بذلك من الواجهة الأمامية ولكن يمكن إضافة سياسة أمان إضافية هنا إذا احتجت
