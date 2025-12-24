-- ============================================================
-- الحل الكامل لمشكلة التقارير اليومية
-- Complete Fix for Daily Reports System
-- التاريخ: 2025-11-20
-- ============================================================

-- ============================================================
-- الخطوة 1: حذف جميع RLS Policies القديمة
-- ============================================================

DROP POLICY IF EXISTS "Users can view own daily reports" ON daily_reports;
DROP POLICY IF EXISTS "Users can insert own daily reports" ON daily_reports;
DROP POLICY IF EXISTS "Users can update own daily reports" ON daily_reports;
DROP POLICY IF EXISTS "Admins can view all daily reports" ON daily_reports;
DROP POLICY IF EXISTS "Admins can update all daily reports" ON daily_reports;

-- ============================================================
-- الخطوة 2: إنشاء RLS Policies جديدة ومُبسطة
-- ============================================================

-- Policy 1: المستخدمون يمكنهم رؤية تقاريرهم فقط
CREATE POLICY "allow_select_own_reports"
  ON daily_reports
  FOR SELECT
  TO authenticated
  USING (
    user_id IN (
      SELECT id FROM users WHERE uid = auth.uid()::text
    )
  );

-- Policy 2: المستخدمون يمكنهم إضافة تقاريرهم
CREATE POLICY "allow_insert_own_reports"
  ON daily_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE uid = auth.uid()::text
    )
  );

-- Policy 3: المستخدمون يمكنهم تحديث تقاريرهم (نفس اليوم فقط)
CREATE POLICY "allow_update_own_reports"
  ON daily_reports
  FOR UPDATE
  TO authenticated
  USING (
    user_id IN (
      SELECT id FROM users WHERE uid = auth.uid()::text
    )
    AND report_date = CURRENT_DATE
  )
  WITH CHECK (
    user_id IN (
      SELECT id FROM users WHERE uid = auth.uid()::text
    )
    AND report_date = CURRENT_DATE
  );

-- Policy 4: المديرون والمشرفون يمكنهم رؤية جميع التقارير
CREATE POLICY "allow_admins_select_all"
  ON daily_reports
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()::text
      AND role IN ('admin', 'moderator', 'team_leader')
    )
  );

-- Policy 5: المديرون يمكنهم تحديث أي تقرير
CREATE POLICY "allow_admins_update_all"
  ON daily_reports
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()::text
      AND role IN ('admin', 'moderator')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()::text
      AND role IN ('admin', 'moderator')
    )
  );

-- ============================================================
-- الخطوة 3: إعادة إنشاء View مع SECURITY INVOKER
-- ============================================================

DROP VIEW IF EXISTS daily_reports_stats CASCADE;

CREATE VIEW daily_reports_stats
WITH (security_invoker = true)
AS
SELECT
  u.id as user_id,
  u.name as user_name,
  u.role as user_role,
  u.employee_id,
  COUNT(dr.id) as total_reports,
  COUNT(CASE WHEN dr.status = 'submitted' THEN 1 END) as submitted_reports,
  COUNT(CASE WHEN dr.status = 'auto_missing' THEN 1 END) as missing_reports,
  COUNT(CASE WHEN dr.is_late = true THEN 1 END) as late_submissions,
  CASE
    WHEN COUNT(dr.id) > 0 THEN
      ROUND((COUNT(CASE WHEN dr.status = 'submitted' THEN 1 END)::numeric / COUNT(dr.id)::numeric) * 100, 2)
    ELSE 0
  END as submission_rate,
  MAX(CASE WHEN dr.status = 'submitted' THEN dr.report_date END) as last_report_date,
  COUNT(CASE WHEN dr.report_date >= DATE_TRUNC('month', CURRENT_DATE) AND dr.status = 'submitted' THEN 1 END) as this_month_submitted,
  COUNT(CASE WHEN dr.report_date >= DATE_TRUNC('month', CURRENT_DATE) AND dr.status = 'auto_missing' THEN 1 END) as this_month_missing
FROM users u
LEFT JOIN daily_reports dr ON u.id = dr.user_id
WHERE u.active = true
GROUP BY u.id, u.name, u.role, u.employee_id;

-- ============================================================
-- الخطوة 4: منح الصلاحيات
-- ============================================================

GRANT SELECT, INSERT, UPDATE ON daily_reports TO authenticated;
GRANT SELECT ON daily_reports_stats TO authenticated;

-- ============================================================
-- الخطوة 5: اختبار الصلاحيات
-- ============================================================

-- اختبر بالـ queries التالية:

-- 1. عرض تقاريري
-- SELECT * FROM daily_reports WHERE user_id IN (SELECT id FROM users WHERE uid = auth.uid()::text);

-- 2. عرض إحصائياتي
-- SELECT * FROM daily_reports_stats WHERE user_id IN (SELECT id FROM users WHERE uid = auth.uid()::text);

-- 3. عد التقارير الكلي (للمديرين فقط)
-- SELECT COUNT(*) FROM daily_reports;
