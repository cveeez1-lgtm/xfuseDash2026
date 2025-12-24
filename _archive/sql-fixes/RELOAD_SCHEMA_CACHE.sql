-- 🔄 إعادة تحميل Schema Cache في Supabase
-- هذا يحل مشكلة PGRST116: Could not find relationship

-- إعادة تحميل Schema Cache
NOTIFY pgrst, 'reload schema';

-- التحقق من وجود Foreign Key
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'client_invoices'
  AND kcu.column_name = 'client_id';

-- ✅ إذا ظهر السطر التالي، فالعلاقة موجودة:
-- client_invoices_client_id_fkey | client_invoices | client_id | clients | id
