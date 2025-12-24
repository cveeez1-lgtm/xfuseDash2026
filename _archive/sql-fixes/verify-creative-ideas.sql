-- Verify creative_ideas table status

-- 1. Check if table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name = 'creative_ideas'
) as table_exists;

-- 2. Count total ideas
SELECT COUNT(*) as total_ideas FROM creative_ideas;

-- 3. Show sample data (first 5 ideas)
SELECT
  id,
  title,
  platform,
  date,
  approval_status,
  created_at
FROM creative_ideas
ORDER BY created_at DESC
LIMIT 5;

-- 4. Check indexes
SELECT
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'creative_ideas';

-- 5. Check RLS policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'creative_ideas';
