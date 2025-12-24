-- ============================================================
-- فحص بيانات نظام التقارير اليومية
-- Check Daily Reports System Data
-- ============================================================

-- 1. التحقق من وجود الجدول
SELECT EXISTS (
  SELECT FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name = 'daily_reports'
) as table_exists;

-- 2. عرض جميع التقارير
SELECT
  dr.id,
  dr.user_id,
  u.name as user_name,
  dr.report_date,
  dr.status,
  dr.submitted_at,
  dr.is_late,
  LEFT(dr.report_content, 50) as content_preview
FROM daily_reports dr
LEFT JOIN users u ON u.id = dr.user_id
ORDER BY dr.submitted_at DESC
LIMIT 10;

-- 3. عرض الإحصائيات
SELECT * FROM daily_reports_stats LIMIT 10;

-- 4. عد التقارير
SELECT
  COUNT(*) as total_reports,
  COUNT(CASE WHEN status = 'submitted' THEN 1 END) as submitted,
  COUNT(CASE WHEN status = 'auto_missing' THEN 1 END) as missing
FROM daily_reports;

-- 5. التحقق من RLS Policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'daily_reports';

-- 6. اختبار الصلاحيات للمستخدم الحالي
-- (قم بتشغيل هذا بعد تسجيل الدخول)
SELECT
  'My Reports' as section,
  COUNT(*) as count
FROM daily_reports dr
JOIN users u ON u.id = dr.user_id
WHERE u.uid = auth.uid()::text;

-- 7. اختبار View الإحصائيات
SELECT *
FROM daily_reports_stats
WHERE user_id IN (
  SELECT id FROM users WHERE uid = auth.uid()::text
);
