-- التحقق من حالة فاتورة "الهيجة ميركا"
SELECT 
  invoice_number,
  client_id,
  approval_status,
  status,
  approved_by,
  approved_at,
  total_amount,
  paid_amount
FROM client_invoices
WHERE invoice_number LIKE '%1763561334325%'
   OR client_id IN (
     SELECT id FROM clients WHERE name LIKE '%ميركا%' OR business_name LIKE '%ميركا%'
   )
ORDER BY created_at DESC;
