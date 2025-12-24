-- Debug: Check client ID column type

SELECT
  column_name,
  data_type,
  udt_name,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'clients'
AND column_name = 'id';

-- Also check the actual client ID
SELECT id, lifecycle_stage
FROM clients
WHERE id::text LIKE '1bf24f15%'
LIMIT 1;
