-- فحص نوع عمود uid في جدول users
SELECT
  column_name,
  data_type,
  udt_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'users'
  AND column_name IN ('id', 'uid');

-- فحص أمثلة
SELECT id, uid, name, pg_typeof(uid) as uid_type
FROM users
LIMIT 3;
