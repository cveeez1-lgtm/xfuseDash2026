-- التحقق من Schema الحالي لجدول client_invoices
SELECT 
  column_name, 
  data_type, 
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'client_invoices'
ORDER BY ordinal_position;
