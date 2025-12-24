-- التحقق من بيانات العملاء المرتبطة بالفواتير المعلقة
SELECT 
  ci.invoice_number,
  ci.client_id,
  c.id AS client_actual_id,
  c.name AS client_name,
  c.business_name,
  c.phone,
  CASE 
    WHEN c.id IS NULL THEN '❌ العميل غير موجود'
    WHEN c.name IS NULL OR c.name = '' THEN '⚠️ اسم العميل فارغ'
    ELSE '✅ بيانات العميل موجودة'
  END AS status
FROM client_invoices ci
LEFT JOIN clients c ON ci.client_id = c.id
WHERE ci.approval_status = 'pending_approval'
ORDER BY ci.created_at DESC
LIMIT 10;
