-- ============================================
-- الإصلاح الكامل لنظام الحضور
-- يحل مشكلتين:
-- 1. عدم وجود سياسة INSERT على attendance_points
-- 2. عدم وجود UNIQUE constraint لـ ON CONFLICT
-- ============================================

-- الخطوة 1: إضافة قيد UNIQUE على جدول attendance_points
-- هذا يسمح باستخدام ON CONFLICT
ALTER TABLE attendance_points
DROP CONSTRAINT IF EXISTS attendance_points_user_date_reason_unique;

ALTER TABLE attendance_points
ADD CONSTRAINT attendance_points_user_date_reason_unique
UNIQUE (user_id, date, reason);

-- الخطوة 2: إضافة سياسة INSERT
DROP POLICY IF EXISTS "System can award points" ON attendance_points;
CREATE POLICY "System can award points"
ON attendance_points FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- الخطوة 3: إضافة سياسة UPDATE للمشرفين
DROP POLICY IF EXISTS "Admins can update points" ON attendance_points;
CREATE POLICY "Admins can update points"
ON attendance_points FOR UPDATE TO authenticated
USING (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
)
WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- الخطوة 4: إضافة سياسة DELETE للمشرفين
DROP POLICY IF EXISTS "Admins can delete points" ON attendance_points;
CREATE POLICY "Admins can delete points"
ON attendance_points FOR DELETE TO authenticated
USING (
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- الخطوة 5: التأكد من سياسة SELECT
DROP POLICY IF EXISTS "Users can view own points" ON attendance_points;
CREATE POLICY "Users can view own points"
ON attendance_points FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR
  EXISTS (SELECT 1 FROM users WHERE users.id = auth.uid() AND users.role = 'admin')
);

-- الخطوة 6: تحديث دالة منح النقاط مع SECURITY DEFINER
CREATE OR REPLACE FUNCTION award_attendance_points()
RETURNS TRIGGER AS $$
BEGIN
  -- منح نقاط فقط للحضور في الوقت المحدد
  IF NEW.check_in IS NOT NULL AND NOT COALESCE(NEW.is_late, false) AND
     (TG_OP = 'INSERT' OR OLD.check_in IS NULL) THEN
    INSERT INTO attendance_points (user_id, points, reason, date)
    VALUES (NEW.user_id, 10, 'On-time check-in', NEW.date)
    ON CONFLICT (user_id, date, reason) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ============================================
-- تم! الآن جرب تسجيل الحضور مرة أخرى
-- ============================================
