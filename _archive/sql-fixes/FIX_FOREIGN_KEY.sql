-- التحقق من وجود Foreign Key بين client_invoices و clients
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

-- إذا لم يكن موجوداً، أضفه:
ALTER TABLE client_invoices
DROP CONSTRAINT IF EXISTS client_invoices_client_id_fkey;

ALTER TABLE client_invoices
ADD CONSTRAINT client_invoices_client_id_fkey
FOREIGN KEY (client_id)
REFERENCES clients(id)
ON DELETE CASCADE;

-- تحديث schema cache في Supabase
NOTIFY pgrst, 'reload schema';
