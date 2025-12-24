-- فحص نوع عمود id في جدول clients
SELECT
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'clients'
  AND column_name = 'id';

-- فحص مثال على قيمة id
SELECT id, name, lifecycle_stage
FROM clients
LIMIT 1;

-- فحص نوع البيانات بشكل أعمق
SELECT
  pg_typeof(id) as id_type,
  id,
  name
FROM clients
LIMIT 1;
