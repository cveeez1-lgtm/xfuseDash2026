-- ============================================================
-- Fix client_invoices.created_by Foreign Key Issue
-- ============================================================
-- المشكلة: created_by UUID REFERENCES users(id)
-- لكن في الكود نستخدم auth.uid() الذي يرجع TEXT وليس UUID
--
-- الحل: تغيير created_by إلى TEXT ليطابق users.uid
-- ============================================================

-- الخطوة 1: حذف الـ Foreign Key القديم
ALTER TABLE client_invoices
DROP CONSTRAINT IF EXISTS client_invoices_created_by_fkey;

-- الخطوة 2: تغيير نوع العمود من UUID إلى TEXT
ALTER TABLE client_invoices
ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;

-- الخطوة 3: إضافة Foreign Key جديد يشير إلى users(uid)
ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_created_by_fkey
FOREIGN KEY (created_by) REFERENCES users(uid) ON DELETE SET NULL;

-- الخطوة 4: إعادة تحميل Schema Cache
NOTIFY pgrst, 'reload schema';

-- الخطوة 5: التحقق
SELECT
  constraint_name,
  table_name,
  column_name
FROM information_schema.key_column_usage
WHERE table_name = 'client_invoices'
  AND column_name = 'created_by';

COMMENT ON COLUMN client_invoices.created_by IS 'معرّف المستخدم الذي أنشأ الفاتورة (users.uid)';
