-- ============================================================
-- إصلاح سياسات RLS لنظام التقارير اليومية
-- Fix RLS Policies for Daily Reports System
-- التاريخ: 2025-11-20
-- ============================================================

-- 1. حذف الـ View القديم
DROP VIEW IF EXISTS daily_reports_stats CASCADE;

-- 2. إنشاء الـ View الجديد مع SECURITY INVOKER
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

-- 3. منح الصلاحيات
GRANT SELECT ON daily_reports_stats TO authenticated;

-- ============================================================
-- تحقق من الصلاحيات
-- ============================================================

-- للتحقق من أن كل شيء يعمل، قم بتشغيل:
-- SELECT * FROM daily_reports_stats WHERE user_id = auth.uid()::uuid;

-- ============================================================
-- ملاحظة:
-- بعد تشغيل هذا الـ Script:
-- 1. المستخدمون سيتمكنون من رؤية إحصائياتهم
-- 2. الـ Admins/Moderators سيتمكنون من رؤية إحصائيات الجميع
-- 3. الـ View الآن يحترم سياسات RLS من جدول daily_reports
-- ============================================================
