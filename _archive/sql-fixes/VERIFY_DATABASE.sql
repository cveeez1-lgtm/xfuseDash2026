-- 🔍 التحقق من حالة قاعدة البيانات

-- 1️⃣ التحقق من وجود جدول clients
SELECT 'جدول clients موجود ✅' AS status,
       COUNT(*) AS total_clients
FROM clients;

-- 2️⃣ التحقق من وجود جدول client_invoices
SELECT 'جدول client_invoices موجود ✅' AS status,
       COUNT(*) AS total_invoices
FROM client_invoices;

-- 3️⃣ التحقق من الفواتير المعلقة
SELECT
  COUNT(*) AS pending_invoices,
  'فواتير معلقة' AS description
FROM client_invoices
WHERE approval_status = 'pending_approval';

-- 4️⃣ التحقق من وجود client_id في الفواتير المعلقة
SELECT
  id,
  invoice_number,
  client_id,
  total_amount,
  approval_status,
  created_at
FROM client_invoices
WHERE approval_status = 'pending_approval'
ORDER BY created_at DESC
LIMIT 5;

-- 5️⃣ التحقق من أن client_id يطابق clients.id
SELECT
  ci.invoice_number,
  ci.client_id,
  c.id AS client_exists,
  c.name AS client_name,
  CASE
    WHEN c.id IS NOT NULL THEN '✅ العميل موجود'
    ELSE '❌ العميل غير موجود!'
  END AS status
FROM client_invoices ci
LEFT JOIN clients c ON ci.client_id = c.id
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at DESC
LIMIT 5;
