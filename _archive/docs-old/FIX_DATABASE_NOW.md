# 🔥 احذف الأعمدة وأعد إنشاءها - الحل النهائي

نفّذ هذا في Supabase SQL Editor:

```sql
-- حذف Constraints
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_approved_by_fkey;
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_rejected_by_fkey;

-- حذف الأعمدة القديمة
ALTER TABLE client_invoices DROP COLUMN IF EXISTS approved_by CASCADE;
ALTER TABLE client_invoices DROP COLUMN IF EXISTS rejected_by CASCADE;

-- إنشاء الأعمدة بالنوع الصحيح (TEXT)
ALTER TABLE client_invoices ADD COLUMN approved_by TEXT;
ALTER TABLE client_invoices ADD COLUMN rejected_by TEXT;
ALTER TABLE client_invoices ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE client_invoices ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ;
ALTER TABLE client_invoices ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- إضافة approval_status
ALTER TABLE client_invoices
ADD COLUMN IF NOT EXISTS approval_status TEXT DEFAULT 'pending_approval' CHECK (
  approval_status IN ('pending_approval', 'approved', 'rejected')
);

UPDATE client_invoices SET approval_status = 'pending_approval' WHERE approval_status IS NULL;

-- تصليح created_by
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_created_by_fkey;
ALTER TABLE client_invoices ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;
ALTER TABLE client_invoices ADD CONSTRAINT client_invoices_created_by_fkey
FOREIGN KEY (created_by) REFERENCES users(uid) ON DELETE SET NULL;

-- حذف وإعادة إنشاء Functions
DROP FUNCTION IF EXISTS approve_invoice CASCADE;
DROP FUNCTION IF EXISTS reject_invoice CASCADE;

CREATE OR REPLACE FUNCTION approve_invoice(p_invoice_id UUID, p_approved_by TEXT)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
BEGIN
  SELECT role INTO v_user_role FROM users WHERE uid = p_approved_by;
  IF v_user_role IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'User not found', 'error_ar', 'المستخدم غير موجود');
  END IF;
  IF v_user_role != 'admin' THEN
    RETURN json_build_object('success', false, 'error', 'Only admins can approve invoices', 'error_ar', 'المدير فقط يستطيع الموافقة على الفواتير');
  END IF;
  SELECT * INTO v_invoice FROM client_invoices WHERE id = p_invoice_id;
  IF v_invoice IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Invoice not found', 'error_ar', 'الفاتورة غير موجودة');
  END IF;
  IF v_invoice.approval_status = 'approved' THEN
    RETURN json_build_object('success', false, 'error', 'Invoice already approved', 'error_ar', 'الفاتورة مُوافق عليها بالفعل');
  END IF;
  UPDATE client_invoices SET approval_status = 'approved', approved_by = p_approved_by, approved_at = NOW(), updated_at = NOW() WHERE id = p_invoice_id;
  RETURN json_build_object('success', true, 'message', 'Invoice approved successfully', 'message_ar', 'تمت الموافقة على الفاتورة بنجاح', 'invoice_id', p_invoice_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION reject_invoice(p_invoice_id UUID, p_rejected_by TEXT, p_rejection_reason TEXT)
RETURNS JSON AS $$
DECLARE
  v_invoice RECORD;
  v_user_role TEXT;
BEGIN
  SELECT role INTO v_user_role FROM users WHERE uid = p_rejected_by;
  IF v_user_role IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'User not found', 'error_ar', 'المستخدم غير موجود');
  END IF;
  IF v_user_role != 'admin' THEN
    RETURN json_build_object('success', false, 'error', 'Only admins can reject invoices', 'error_ar', 'المدير فقط يستطيع رفض الفواتير');
  END IF;
  SELECT * INTO v_invoice FROM client_invoices WHERE id = p_invoice_id;
  IF v_invoice IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Invoice not found', 'error_ar', 'الفاتورة غير موجودة');
  END IF;
  IF v_invoice.approval_status = 'rejected' THEN
    RETURN json_build_object('success', false, 'error', 'Invoice already rejected', 'error_ar', 'الفاتورة مرفوضة بالفعل');
  END IF;
  UPDATE client_invoices SET approval_status = 'rejected', rejected_by = p_rejected_by, rejected_at = NOW(), rejection_reason = p_rejection_reason, updated_at = NOW() WHERE id = p_invoice_id;
  RETURN json_build_object('success', true, 'message', 'Invoice rejected successfully', 'message_ar', 'تم رفض الفاتورة بنجاح', 'invoice_id', p_invoice_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- تحديث Schema Cache
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);
NOTIFY pgrst, 'reload schema';

-- التحقق
SELECT column_name, data_type FROM information_schema.columns
WHERE table_name = 'client_invoices'
AND column_name IN ('approved_by', 'rejected_by', 'created_by')
ORDER BY column_name;
```

بعدها: `npm run dev`
