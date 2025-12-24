-- ============================================================
-- 🔥 الحل النهائي الشامل - نفّذ هذا في Supabase SQL Editor
-- ============================================================
-- يحل جميع المشاكل:
-- 1. إضافة أعمدة approval
-- 2. إنشاء Functions (approve_invoice, reject_invoice)
-- 3. تصليح Foreign Keys
-- 4. تحديث Schema Cache
-- ============================================================

-- ============================================================
-- الخطوة 1: إضافة أعمدة Approval إلى client_invoices
-- ============================================================

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending_approval' CHECK (
  approval_status IN ('pending_approval', 'approved', 'rejected')
);

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_by TEXT;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_by TEXT;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;

-- تحديث الفواتير الموجودة
UPDATE client_invoices
SET approval_status = 'pending_approval'
WHERE approval_status IS NULL;

-- ============================================================
-- الخطوة 2: تصليح Foreign Keys
-- ============================================================

-- تصليح client_id
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_client_id_fkey;
ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_client_id_fkey
FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

-- تصليح created_by
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_created_by_fkey;
ALTER TABLE client_invoices
ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_created_by_fkey
FOREIGN KEY (created_by) REFERENCES users(uid) ON DELETE SET NULL;

-- تصليح approved_by
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_approved_by_fkey;
ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_approved_by_fkey
FOREIGN KEY (approved_by) REFERENCES users(uid) ON DELETE SET NULL;

-- تصليح rejected_by
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_rejected_by_fkey;
ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_rejected_by_fkey
FOREIGN KEY (rejected_by) REFERENCES users(uid) ON DELETE SET NULL;

-- ============================================================
-- الخطوة 3: إنشاء Indexes
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_client_invoices_client_id ON client_invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_client_invoices_approval_status ON client_invoices(approval_status);
CREATE INDEX IF NOT EXISTS idx_client_invoices_status ON client_invoices(status);

-- ============================================================
-- الخطوة 4: إنشاء Function للموافقة على الفاتورة
-- ============================================================

CREATE OR REPLACE FUNCTION approve_invoice(
  p_invoice_id UUID,
  p_approved_by TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
BEGIN
  -- التحقق من أن المستخدم هو مدير
  SELECT role INTO v_user_role
  FROM users
  WHERE uid = p_approved_by;

  IF v_user_role IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not found',
      'error_ar', 'المستخدم غير موجود'
    );
  END IF;

  IF v_user_role != 'admin' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Only admins can approve invoices',
      'error_ar', 'المدير فقط يستطيع الموافقة على الفواتير'
    );
  END IF;

  -- جلب الفاتورة
  SELECT * INTO v_invoice
  FROM client_invoices
  WHERE id = p_invoice_id;

  IF v_invoice IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invoice not found',
      'error_ar', 'الفاتورة غير موجودة'
    );
  END IF;

  IF v_invoice.approval_status = 'approved' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invoice already approved',
      'error_ar', 'الفاتورة مُوافق عليها بالفعل'
    );
  END IF;

  -- الموافقة على الفاتورة
  UPDATE client_invoices
  SET
    approval_status = 'approved',
    approved_by = p_approved_by,
    approved_at = NOW(),
    updated_at = NOW()
  WHERE id = p_invoice_id;

  RETURN json_build_object(
    'success', true,
    'message', 'Invoice approved successfully',
    'message_ar', 'تمت الموافقة على الفاتورة بنجاح',
    'invoice_id', p_invoice_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION approve_invoice IS 'الموافقة على الفاتورة - المدير فقط';

-- ============================================================
-- الخطوة 5: إنشاء Function لرفض الفاتورة
-- ============================================================

CREATE OR REPLACE FUNCTION reject_invoice(
  p_invoice_id UUID,
  p_rejected_by TEXT,
  p_rejection_reason TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
BEGIN
  -- التحقق من أن المستخدم هو مدير
  SELECT role INTO v_user_role
  FROM users
  WHERE uid = p_rejected_by;

  IF v_user_role IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not found',
      'error_ar', 'المستخدم غير موجود'
    );
  END IF;

  IF v_user_role != 'admin' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Only admins can reject invoices',
      'error_ar', 'المدير فقط يستطيع رفض الفواتير'
    );
  END IF;

  -- جلب الفاتورة
  SELECT * INTO v_invoice
  FROM client_invoices
  WHERE id = p_invoice_id;

  IF v_invoice IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invoice not found',
      'error_ar', 'الفاتورة غير موجودة'
    );
  END IF;

  IF v_invoice.approval_status = 'rejected' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invoice already rejected',
      'error_ar', 'الفاتورة مرفوضة بالفعل'
    );
  END IF;

  -- رفض الفاتورة
  UPDATE client_invoices
  SET
    approval_status = 'rejected',
    rejected_by = p_rejected_by,
    rejected_at = NOW(),
    rejection_reason = p_rejection_reason,
    updated_at = NOW()
  WHERE id = p_invoice_id;

  RETURN json_build_object(
    'success', true,
    'message', 'Invoice rejected successfully',
    'message_ar', 'تم رفض الفاتورة بنجاح',
    'invoice_id', p_invoice_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION reject_invoice IS 'رفض الفاتورة - المدير فقط';

-- ============================================================
-- الخطوة 6: إنشاء Views للتقارير
-- ============================================================

CREATE OR REPLACE VIEW pending_approval_invoices AS
SELECT
  ci.*,
  c.name AS client_name,
  c.business_name,
  c.email AS client_email,
  u.full_name AS creator_name,
  u.email AS creator_email,
  u.role AS creator_role
FROM client_invoices ci
LEFT JOIN clients c ON ci.client_id = c.id
LEFT JOIN users u ON ci.created_by = u.uid
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at DESC;

COMMENT ON VIEW pending_approval_invoices IS 'الفواتير المعلقة - في انتظار الموافقة';

CREATE OR REPLACE VIEW invoice_approval_stats AS
SELECT
  COUNT(*) FILTER (WHERE approval_status = 'pending_approval') AS pending,
  COUNT(*) FILTER (WHERE approval_status = 'approved') AS approved,
  COUNT(*) FILTER (WHERE approval_status = 'rejected') AS rejected,
  COUNT(*) AS total
FROM client_invoices;

COMMENT ON VIEW invoice_approval_stats IS 'إحصائيات الموافقة على الفواتير';

-- ============================================================
-- الخطوة 7: تحديث Schema Cache
-- ============================================================

NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);
NOTIFY pgrst, 'reload schema';

-- ============================================================
-- الخطوة 8: التحقق من النتيجة
-- ============================================================

-- التحقق من الأعمدة
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'client_invoices'
AND column_name LIKE '%approval%'
ORDER BY column_name;

-- التحقق من Functions
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_name IN ('approve_invoice', 'reject_invoice')
AND routine_schema = 'public';

-- التحقق من Views
SELECT table_name
FROM information_schema.views
WHERE table_name IN ('pending_approval_invoices', 'invoice_approval_stats')
AND table_schema = 'public';

-- التحقق من البيانات
SELECT * FROM invoice_approval_stats;

SELECT
  invoice_number,
  approval_status,
  total_amount,
  created_at
FROM client_invoices
WHERE approval_status = 'pending_approval'
ORDER BY created_at DESC
LIMIT 5;

-- ============================================================
-- ✅ النتيجة المتوقعة:
-- ============================================================
-- 1. ✅ 6 أعمدة approval (approval_status, approved_by, approved_at, ...)
-- 2. ✅ 2 Functions (approve_invoice, reject_invoice)
-- 3. ✅ 2 Views (pending_approval_invoices, invoice_approval_stats)
-- 4. ✅ Stats تظهر: pending=7, approved=0, rejected=0, total=7
-- 5. ✅ 7 فواتير معلقة
--
-- بعد تنفيذ هذا الكود:
-- 1. أعد تشغيل: npm run dev
-- 2. افتح: http://localhost:3000/financial-approvals
-- 3. جرّب الموافقة على فاتورة ✅
-- ============================================================
