-- ============================================================
-- نظام الموافقة على الفواتير (Invoice Approval Workflow)
-- Created: 2025-11-19
-- ============================================================

-- ============================================================
-- 1. تحديث جدول client_invoices لإضافة نظام الموافقة
-- ============================================================

-- إضافة أعمدة الموافقة
ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending_approval' CHECK (
  approval_status IN (
    'pending_approval',  -- بانتظار موافقة المدير
    'approved',          -- تمت الموافقة
    'rejected'           -- مرفوضة
  )
);

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id);

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_by UUID REFERENCES users(id);

ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;

-- إضافة index
CREATE INDEX IF NOT EXISTS idx_client_invoices_approval_status ON client_invoices(approval_status);

-- تعليق
COMMENT ON COLUMN client_invoices.approval_status IS 'حالة موافقة المدير على الفاتورة';

-- ============================================================
-- 2. تحديث Function حساب المرتبات (فقط عند الموافقة والدفع)
-- ============================================================

-- حذف الـ Function القديمة
DROP FUNCTION IF EXISTS calculate_employee_salaries_on_payment() CASCADE;

-- إنشاء Function جديدة مع التحقق من الموافقة
CREATE OR REPLACE FUNCTION calculate_employee_salaries_on_payment()
RETURNS TRIGGER AS $$
DECLARE
  v_invoice RECORD;
  v_team RECORD;
  v_config RECORD;
  v_percentage DECIMAL(5, 2);
  v_salary DECIMAL(12, 2);
BEGIN
  -- جلب معلومات الفاتورة
  SELECT * INTO v_invoice
  FROM client_invoices
  WHERE id = NEW.id;

  -- ✅ شرط جديد: التحقق من أن الفاتورة مُوافق عليها ومدفوعة بالكامل
  IF v_invoice.approval_status = 'approved' AND v_invoice.status = 'paid' THEN
    -- جلب فريق العمل المعين للعميل
    FOR v_team IN
      SELECT * FROM client_team_assignments
      WHERE client_id = v_invoice.client_id
      AND is_active = true
    LOOP
      -- جلب النسبة (مخصصة أو افتراضية)
      IF v_team.custom_percentage IS NOT NULL THEN
        v_percentage := v_team.custom_percentage;
      ELSE
        SELECT percentage INTO v_percentage
        FROM employee_percentage_config
        WHERE role_name = v_team.role
        AND is_active = true;
      END IF;

      -- حساب المرتب
      v_salary := v_invoice.paid_amount * (v_percentage / 100);

      -- إدخال المرتب (أو تحديثه إذا كان موجود)
      INSERT INTO employee_salaries (
        employee_id,
        month,
        year,
        client_id,
        invoice_id,
        role,
        percentage_used,
        base_amount,
        calculated_salary,
        currency,
        status
      ) VALUES (
        v_team.employee_id,
        EXTRACT(MONTH FROM v_invoice.invoice_date),
        EXTRACT(YEAR FROM v_invoice.invoice_date),
        v_invoice.client_id,
        v_invoice.id,
        v_team.role,
        v_percentage,
        v_invoice.paid_amount,
        v_salary,
        v_invoice.currency,
        'pending'
      )
      ON CONFLICT (employee_id, client_id, invoice_id, role)
      DO UPDATE SET
        calculated_salary = v_salary,
        base_amount = v_invoice.paid_amount,
        percentage_used = v_percentage,
        updated_at = NOW();
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ✅ تحديث الـ Trigger ليشمل approval_status
DROP TRIGGER IF EXISTS trigger_calculate_salaries_on_invoice_update ON client_invoices;

CREATE TRIGGER trigger_calculate_salaries_on_invoice_update
AFTER UPDATE OF status, paid_amount, approval_status ON client_invoices
FOR EACH ROW
WHEN (NEW.approval_status = 'approved' AND NEW.status = 'paid' AND (OLD.status != 'paid' OR OLD.approval_status != 'approved'))
EXECUTE FUNCTION calculate_employee_salaries_on_payment();

COMMENT ON FUNCTION calculate_employee_salaries_on_payment IS 'حساب مرتبات الموظفين عند موافقة المدير ودفع الفاتورة بالكامل';

-- ============================================================
-- 3. Function للموافقة على الفاتورة (من المدير فقط)
-- ============================================================

CREATE OR REPLACE FUNCTION approve_invoice(
  p_invoice_id UUID,
  p_approved_by UUID
)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
  v_result JSON;
BEGIN
  -- التحقق من أن المستخدم هو مدير
  SELECT role INTO v_user_role
  FROM users
  WHERE uid = p_approved_by;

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
-- 4. Function لرفض الفاتورة (من المدير فقط)
-- ============================================================

CREATE OR REPLACE FUNCTION reject_invoice(
  p_invoice_id UUID,
  p_rejected_by UUID,
  p_rejection_reason TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
  v_result JSON;
BEGIN
  -- التحقق من أن المستخدم هو مدير
  SELECT role INTO v_user_role
  FROM users
  WHERE uid = p_rejected_by;

  IF v_user_role != 'admin' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Only admins can reject invoices',
      'error_ar', 'المدير فقط يستطيع رفض الفواتير'
    );
  END IF;

  -- التحقق من وجود سبب الرفض
  IF p_rejection_reason IS NULL OR TRIM(p_rejection_reason) = '' THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Rejection reason is required',
      'error_ar', 'سبب الرفض مطلوب'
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
-- 5. View: الفواتير المعلقة (بانتظار موافقة المدير)
-- ============================================================

CREATE OR REPLACE VIEW pending_approval_invoices AS
SELECT
  ci.id,
  ci.invoice_number,
  ci.invoice_date,
  ci.due_date,
  ci.total_amount,
  ci.currency,
  ci.approval_status,
  ci.created_at,

  -- معلومات العميل
  c.name AS client_name,
  c.business_name AS client_business_name,

  -- من أنشأ الفاتورة
  u.full_name AS created_by_name,
  u.email AS created_by_email,
  u.role AS created_by_role,

  -- عدد الأيام منذ الإنشاء
  EXTRACT(DAY FROM NOW() - ci.created_at) AS days_pending
FROM client_invoices ci
LEFT JOIN clients c ON c.id = ci.client_id
LEFT JOIN users u ON u.id = ci.created_by
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at ASC;

COMMENT ON VIEW pending_approval_invoices IS 'الفواتير المعلقة بانتظار موافقة المدير';

-- ============================================================
-- 6. View: إحصائيات الموافقة على الفواتير
-- ============================================================

CREATE OR REPLACE VIEW invoice_approval_stats AS
SELECT
  COUNT(*) FILTER (WHERE approval_status = 'pending_approval') AS pending_count,
  COUNT(*) FILTER (WHERE approval_status = 'approved') AS approved_count,
  COUNT(*) FILTER (WHERE approval_status = 'rejected') AS rejected_count,
  COUNT(*) AS total_count,

  -- النسب المئوية
  ROUND(
    COUNT(*) FILTER (WHERE approval_status = 'pending_approval')::DECIMAL /
    NULLIF(COUNT(*), 0) * 100, 2
  ) AS pending_percentage,

  ROUND(
    COUNT(*) FILTER (WHERE approval_status = 'approved')::DECIMAL /
    NULLIF(COUNT(*), 0) * 100, 2
  ) AS approved_percentage,

  ROUND(
    COUNT(*) FILTER (WHERE approval_status = 'rejected')::DECIMAL /
    NULLIF(COUNT(*), 0) * 100, 2
  ) AS rejected_percentage,

  -- متوسط وقت الموافقة (بالساعات)
  AVG(
    EXTRACT(EPOCH FROM (approved_at - created_at)) / 3600
  ) FILTER (WHERE approval_status = 'approved') AS avg_approval_time_hours
FROM client_invoices;

COMMENT ON VIEW invoice_approval_stats IS 'إحصائيات الموافقة على الفواتير';

-- ============================================================
-- 7. تحديث RLS Policies
-- ============================================================

-- السماح للجميع برؤية الفواتير المعلقة
DROP POLICY IF EXISTS "Allow authenticated users to view invoices" ON client_invoices;

CREATE POLICY "Allow authenticated users to view invoices" ON client_invoices
FOR SELECT TO authenticated
USING (true);

-- السماح للموظفين بإضافة فواتير (ستكون معلقة تلقائياً)
DROP POLICY IF EXISTS "Allow authenticated users to insert invoices" ON client_invoices;

CREATE POLICY "Allow authenticated users to insert invoices" ON client_invoices
FOR INSERT TO authenticated
WITH CHECK (
  approval_status = 'pending_approval'  -- ✅ يجب أن تكون معلقة
);

-- السماح للمدير فقط بالموافقة/الرفض/التعديل
DROP POLICY IF EXISTS "Allow authenticated users to update invoices" ON client_invoices;

CREATE POLICY "Only admins can approve or update invoices" ON client_invoices
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE uid = auth.uid()
    AND role = 'admin'
  )
);

-- ============================================================
-- 8. تحديث الفواتير الموجودة
-- ============================================================

-- جعل جميع الفواتير القديمة "موافق عليها" تلقائياً
UPDATE client_invoices
SET
  approval_status = 'approved',
  approved_at = created_at
WHERE approval_status IS NULL
OR approval_status = 'pending_approval';

-- ============================================================
-- End of Invoice Approval Workflow Migration
-- ============================================================

COMMENT ON SCHEMA public IS 'نظام الموافقة على الفواتير - المدير فقط يوافق على الفواتير';
