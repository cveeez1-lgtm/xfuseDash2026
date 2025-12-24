-- ============================================================
-- 🔥 نفّذ هذا الكود الآن في Supabase SQL Editor
-- سيحل مشكلة PGRST116 نهائياً
-- ============================================================

-- الخطوة 1: حذف وإعادة إنشاء Foreign Key الرئيسي
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_client_id_fkey;

ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_client_id_fkey
FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE;

-- الخطوة 2: تصليح created_by
ALTER TABLE client_invoices DROP CONSTRAINT IF EXISTS client_invoices_created_by_fkey;

ALTER TABLE client_invoices
ALTER COLUMN created_by TYPE TEXT USING created_by::TEXT;

ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_created_by_fkey
FOREIGN KEY (created_by) REFERENCES users(uid) ON DELETE SET NULL;

-- الخطوة 3: إنشاء Indexes للأداء
CREATE INDEX IF NOT EXISTS idx_client_invoices_client_id ON client_invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_client_invoices_approval_status ON client_invoices(approval_status);

-- الخطوة 4: تحديث Schema Cache (الأهم!)
NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);
NOTIFY pgrst, 'reload schema';

-- الخطوة 5: اختبار النتيجة
SELECT
  ci.invoice_number,
  c.name AS client_name,
  ci.total_amount,
  ci.approval_status
FROM client_invoices ci
INNER JOIN clients c ON ci.client_id = c.id
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at DESC;

-- ✅ يجب أن ترى 7 فواتير هنا
-- ✅ بعد تنفيذ هذا الكود:
--    1. أعد تشغيل: npm run dev (Ctrl+C ثم npm run dev)
--    2. افتح: http://localhost:3000/financial-approvals
--    3. اضغط F5
--    4. 🎉 الفواتير ستظهر!
