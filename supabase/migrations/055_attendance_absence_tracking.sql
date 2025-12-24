-- ============================================
-- Migration: نظام تتبع الغياب وتحويل التأخير
-- الإصدار: 055
-- الوصف: إضافة نظام احتساب أيام الغياب من ساعات التأخير
-- القاعدة: كل 8 ساعات تأخير = 4 أيام غياب
-- ============================================

-- 1. إضافة حقول جديدة لجدول attendance إذا لم تكن موجودة
DO $$
BEGIN
  -- إضافة حقل إجمالي دقائق التأخير التراكمي
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'cumulative_late_minutes'
  ) THEN
    ALTER TABLE attendance ADD COLUMN cumulative_late_minutes INTEGER DEFAULT 0;
  END IF;

  -- إضافة حقل أيام الغياب المحسوبة من التأخير
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'attendance' AND column_name = 'late_based_absence_days'
  ) THEN
    ALTER TABLE attendance ADD COLUMN late_based_absence_days DECIMAL(5,2) DEFAULT 0;
  END IF;
END $$;

-- 2. إنشاء جدول إعدادات تحويل التأخير إلى غياب
CREATE TABLE IF NOT EXISTS late_to_absence_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  late_hours_threshold INTEGER NOT NULL DEFAULT 8, -- عدد ساعات التأخير المطلوبة
  absence_days_equivalent INTEGER NOT NULL DEFAULT 4, -- عدد أيام الغياب المقابلة
  hours_per_absence_day DECIMAL(5,2) NOT NULL DEFAULT 2, -- ساعات لكل يوم غياب
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- إدراج الإعدادات الافتراضية
INSERT INTO late_to_absence_settings (late_hours_threshold, absence_days_equivalent, hours_per_absence_day)
VALUES (8, 4, 2)
ON CONFLICT DO NOTHING;

-- 3. إنشاء جدول سجل الغياب الشهري
CREATE TABLE IF NOT EXISTS monthly_absence_summary (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL CHECK (year >= 2020),
  total_late_minutes INTEGER DEFAULT 0,
  total_late_hours DECIMAL(10,2) DEFAULT 0,
  actual_absence_days INTEGER DEFAULT 0,
  late_based_absence_days DECIMAL(5,2) DEFAULT 0,
  total_absence_days DECIMAL(5,2) DEFAULT 0,
  attended_days INTEGER DEFAULT 0,
  total_work_days INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, month, year)
);

-- 4. تمكين RLS على الجداول الجديدة
ALTER TABLE late_to_absence_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_absence_summary ENABLE ROW LEVEL SECURITY;

-- 5. سياسات RLS لجدول الإعدادات
DROP POLICY IF EXISTS "Admins can manage late_to_absence_settings" ON late_to_absence_settings;
CREATE POLICY "Admins can manage late_to_absence_settings"
ON late_to_absence_settings FOR ALL TO authenticated
USING (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

DROP POLICY IF EXISTS "All users can view late_to_absence_settings" ON late_to_absence_settings;
CREATE POLICY "All users can view late_to_absence_settings"
ON late_to_absence_settings FOR SELECT TO authenticated
USING (true);

-- 6. سياسات RLS لجدول ملخص الغياب الشهري
DROP POLICY IF EXISTS "Users can view own monthly_absence_summary" ON monthly_absence_summary;
CREATE POLICY "Users can view own monthly_absence_summary"
ON monthly_absence_summary FOR SELECT TO authenticated
USING (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

DROP POLICY IF EXISTS "System can insert monthly_absence_summary" ON monthly_absence_summary;
CREATE POLICY "System can insert monthly_absence_summary"
ON monthly_absence_summary FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid() OR
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

DROP POLICY IF EXISTS "Admins can update monthly_absence_summary" ON monthly_absence_summary;
CREATE POLICY "Admins can update monthly_absence_summary"
ON monthly_absence_summary FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- 7. دالة لحساب وتحديث ملخص الغياب الشهري
CREATE OR REPLACE FUNCTION update_monthly_absence_summary()
RETURNS TRIGGER AS $$
DECLARE
  v_month INTEGER;
  v_year INTEGER;
  v_total_late_minutes INTEGER;
  v_hours_per_absence_day DECIMAL;
  v_late_based_absence_days DECIMAL;
BEGIN
  -- استخراج الشهر والسنة من تاريخ الحضور
  v_month := EXTRACT(MONTH FROM NEW.date);
  v_year := EXTRACT(YEAR FROM NEW.date);

  -- جلب إعدادات التحويل
  SELECT hours_per_absence_day INTO v_hours_per_absence_day
  FROM late_to_absence_settings
  WHERE is_active = true
  LIMIT 1;

  IF v_hours_per_absence_day IS NULL THEN
    v_hours_per_absence_day := 2; -- القيمة الافتراضية
  END IF;

  -- حساب إجمالي دقائق التأخير للشهر
  SELECT COALESCE(SUM(late_minutes), 0) INTO v_total_late_minutes
  FROM attendance
  WHERE user_id = NEW.user_id
    AND EXTRACT(MONTH FROM date) = v_month
    AND EXTRACT(YEAR FROM date) = v_year
    AND is_late = true;

  -- حساب أيام الغياب المحسوبة من التأخير
  v_late_based_absence_days := FLOOR((v_total_late_minutes / 60.0) / v_hours_per_absence_day);

  -- تحديث أو إدراج ملخص الغياب الشهري
  INSERT INTO monthly_absence_summary (
    user_id, month, year, total_late_minutes, total_late_hours,
    late_based_absence_days, updated_at
  )
  VALUES (
    NEW.user_id, v_month, v_year, v_total_late_minutes,
    v_total_late_minutes / 60.0, v_late_based_absence_days, NOW()
  )
  ON CONFLICT (user_id, month, year) DO UPDATE SET
    total_late_minutes = EXCLUDED.total_late_minutes,
    total_late_hours = EXCLUDED.total_late_hours,
    late_based_absence_days = EXCLUDED.late_based_absence_days,
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 8. إنشاء trigger لتحديث ملخص الغياب تلقائياً
DROP TRIGGER IF EXISTS trigger_update_monthly_absence ON attendance;
CREATE TRIGGER trigger_update_monthly_absence
AFTER INSERT OR UPDATE ON attendance
FOR EACH ROW
EXECUTE FUNCTION update_monthly_absence_summary();

-- 9. دالة للحصول على إحصائيات الغياب والتأخير للموظف
CREATE OR REPLACE FUNCTION get_employee_absence_stats(
  p_user_id UUID,
  p_month INTEGER DEFAULT NULL,
  p_year INTEGER DEFAULT NULL
)
RETURNS TABLE (
  total_late_minutes INTEGER,
  total_late_hours DECIMAL,
  actual_absence_days INTEGER,
  late_based_absence_days DECIMAL,
  total_absence_days DECIMAL,
  attended_days INTEGER,
  total_work_days INTEGER,
  attendance_rate DECIMAL
) AS $$
DECLARE
  v_month INTEGER;
  v_year INTEGER;
  v_hours_per_absence_day DECIMAL;
BEGIN
  -- استخدام الشهر والسنة الحالية إذا لم يتم تحديدها
  v_month := COALESCE(p_month, EXTRACT(MONTH FROM CURRENT_DATE));
  v_year := COALESCE(p_year, EXTRACT(YEAR FROM CURRENT_DATE));

  -- جلب إعدادات التحويل
  SELECT ltas.hours_per_absence_day INTO v_hours_per_absence_day
  FROM late_to_absence_settings ltas
  WHERE ltas.is_active = true
  LIMIT 1;

  IF v_hours_per_absence_day IS NULL THEN
    v_hours_per_absence_day := 2;
  END IF;

  RETURN QUERY
  SELECT
    COALESCE(SUM(a.late_minutes)::INTEGER, 0) as total_late_minutes,
    COALESCE(SUM(a.late_minutes) / 60.0, 0)::DECIMAL as total_late_hours,
    COUNT(CASE WHEN a.check_in IS NULL AND a.status = 'absent' THEN 1 END)::INTEGER as actual_absence_days,
    FLOOR(COALESCE(SUM(a.late_minutes) / 60.0 / v_hours_per_absence_day, 0))::DECIMAL as late_based_absence_days,
    (COUNT(CASE WHEN a.check_in IS NULL AND a.status = 'absent' THEN 1 END) +
     FLOOR(COALESCE(SUM(a.late_minutes) / 60.0 / v_hours_per_absence_day, 0)))::DECIMAL as total_absence_days,
    COUNT(CASE WHEN a.check_in IS NOT NULL THEN 1 END)::INTEGER as attended_days,
    COUNT(*)::INTEGER as total_work_days,
    (COUNT(CASE WHEN a.check_in IS NOT NULL THEN 1 END)::DECIMAL / NULLIF(COUNT(*), 0) * 100)::DECIMAL as attendance_rate
  FROM attendance a
  WHERE a.user_id = p_user_id
    AND EXTRACT(MONTH FROM a.date) = v_month
    AND EXTRACT(YEAR FROM a.date) = v_year;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 10. إضافة تعليقات على الجداول
COMMENT ON TABLE late_to_absence_settings IS 'إعدادات تحويل ساعات التأخير إلى أيام غياب';
COMMENT ON TABLE monthly_absence_summary IS 'ملخص الغياب الشهري لكل موظف';
COMMENT ON FUNCTION get_employee_absence_stats IS 'دالة للحصول على إحصائيات الغياب والتأخير للموظف';

-- ============================================
-- تم! النظام جاهز للاستخدام
-- ============================================
