-- ============================================================
-- نظام التقارير اليومية للموظفين
-- Daily Reports System for Employees
-- Created: 2025-11-20
-- ============================================================

-- ============================================================
-- 1. جدول التقارير اليومية
-- ============================================================

CREATE TABLE IF NOT EXISTS daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- معلومات التقرير
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  report_date DATE NOT NULL,
  report_content TEXT NOT NULL,

  -- حالة التقرير
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'auto_missing', 'late_submission')
  ),

  -- معلومات التسليم
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  submission_day TEXT, -- 'saturday', 'sunday', ..., 'thursday' (excluding friday)
  is_late BOOLEAN DEFAULT false,

  -- ملاحظات
  notes TEXT,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,

  -- التواريخ
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Unique constraint: one report per user per day
  UNIQUE(user_id, report_date)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_reports_user_id ON daily_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_reports_date ON daily_reports(report_date);
CREATE INDEX IF NOT EXISTS idx_daily_reports_status ON daily_reports(status);
CREATE INDEX IF NOT EXISTS idx_daily_reports_user_date ON daily_reports(user_id, report_date);

-- Comment
COMMENT ON TABLE daily_reports IS 'جدول التقارير اليومية للموظفين - يسجل تقرير يومي لكل موظف';
COMMENT ON COLUMN daily_reports.status IS 'submitted: تم التسليم | auto_missing: مفقود تلقائياً | late_submission: تسليم متأخر';
COMMENT ON COLUMN daily_reports.submission_day IS 'اسم اليوم الذي تم فيه التسليم (لا يشمل الجمعة)';

-- ============================================================
-- 2. Function: التحقق من التقارير المفقودة تلقائياً
-- ============================================================

CREATE OR REPLACE FUNCTION check_missing_daily_reports()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_yesterday DATE;
  v_day_name TEXT;
  v_user RECORD;
BEGIN
  -- Get yesterday's date
  v_yesterday := CURRENT_DATE - INTERVAL '1 day';

  -- Get day name in English (0=Sunday, 1=Monday, ..., 6=Saturday)
  v_day_name := TO_CHAR(v_yesterday, 'Day');

  -- Skip if yesterday was Friday
  IF TRIM(v_day_name) = 'Friday' THEN
    RETURN;
  END IF;

  -- Loop through all active users
  FOR v_user IN
    SELECT id FROM users WHERE active = true
  LOOP
    -- Check if user has submitted report for yesterday
    IF NOT EXISTS (
      SELECT 1 FROM daily_reports
      WHERE user_id = v_user.id
      AND report_date = v_yesterday
    ) THEN
      -- Insert missing report record
      INSERT INTO daily_reports (
        user_id,
        report_date,
        report_content,
        status,
        submission_day,
        is_late
      ) VALUES (
        v_user.id,
        v_yesterday,
        'لم يتم تسليم التقرير اليومي',
        'auto_missing',
        LOWER(TRIM(v_day_name)),
        true
      );
    END IF;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION check_missing_daily_reports() IS 'دالة للتحقق من التقارير المفقودة وإنشاء سجلات تلقائية (تستبعد يوم الجمعة)';

-- ============================================================
-- 3. View: إحصائيات التقارير اليومية للموظفين
-- ============================================================

CREATE OR REPLACE VIEW daily_reports_stats AS
SELECT
  u.id as user_id,
  u.name as user_name,
  u.role as user_role,
  u.employee_id,

  -- Total reports
  COUNT(dr.id) as total_reports,

  -- Submitted reports
  COUNT(CASE WHEN dr.status = 'submitted' THEN 1 END) as submitted_reports,

  -- Missing reports
  COUNT(CASE WHEN dr.status = 'auto_missing' THEN 1 END) as missing_reports,

  -- Late submissions
  COUNT(CASE WHEN dr.is_late = true THEN 1 END) as late_submissions,

  -- Submission rate
  CASE
    WHEN COUNT(dr.id) > 0 THEN
      ROUND((COUNT(CASE WHEN dr.status = 'submitted' THEN 1 END)::numeric / COUNT(dr.id)::numeric) * 100, 2)
    ELSE 0
  END as submission_rate,

  -- Last report date
  MAX(CASE WHEN dr.status = 'submitted' THEN dr.report_date END) as last_report_date,

  -- Current month stats
  COUNT(CASE
    WHEN dr.report_date >= DATE_TRUNC('month', CURRENT_DATE)
    AND dr.status = 'submitted'
    THEN 1
  END) as this_month_submitted,

  COUNT(CASE
    WHEN dr.report_date >= DATE_TRUNC('month', CURRENT_DATE)
    AND dr.status = 'auto_missing'
    THEN 1
  END) as this_month_missing

FROM users u
LEFT JOIN daily_reports dr ON u.id = dr.user_id
WHERE u.active = true
GROUP BY u.id, u.name, u.role, u.employee_id;

COMMENT ON VIEW daily_reports_stats IS 'إحصائيات التقارير اليومية لكل موظف';

-- ============================================================
-- 4. RLS Policies
-- ============================================================

-- Enable RLS
ALTER TABLE daily_reports ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own reports
CREATE POLICY "Users can view own daily reports"
  ON daily_reports
  FOR SELECT
  USING (auth.uid()::text IN (
    SELECT uid FROM users WHERE id = daily_reports.user_id
  ));

-- Policy: Users can insert their own reports
CREATE POLICY "Users can insert own daily reports"
  ON daily_reports
  FOR INSERT
  WITH CHECK (auth.uid()::text IN (
    SELECT uid FROM users WHERE id = daily_reports.user_id
  ));

-- Policy: Users can update their own reports (only if submitted today)
CREATE POLICY "Users can update own daily reports"
  ON daily_reports
  FOR UPDATE
  USING (
    auth.uid()::text IN (
      SELECT uid FROM users WHERE id = daily_reports.user_id
    )
    AND report_date = CURRENT_DATE
  );

-- Policy: Admins and moderators can view all reports
CREATE POLICY "Admins can view all daily reports"
  ON daily_reports
  FOR SELECT
  USING (auth.uid()::text IN (
    SELECT uid FROM users WHERE role IN ('admin', 'moderator', 'team_leader')
  ));

-- Policy: Admins can update any report
CREATE POLICY "Admins can update all daily reports"
  ON daily_reports
  FOR UPDATE
  USING (auth.uid()::text IN (
    SELECT uid FROM users WHERE role IN ('admin', 'moderator')
  ));

-- ============================================================
-- 5. Function: تحديث updated_at تلقائياً
-- ============================================================

CREATE OR REPLACE FUNCTION update_daily_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_daily_reports_updated_at
  BEFORE UPDATE ON daily_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_reports_updated_at();

-- ============================================================
-- 6. Grant permissions
-- ============================================================

GRANT SELECT, INSERT, UPDATE ON daily_reports TO authenticated;
GRANT SELECT ON daily_reports_stats TO authenticated;
