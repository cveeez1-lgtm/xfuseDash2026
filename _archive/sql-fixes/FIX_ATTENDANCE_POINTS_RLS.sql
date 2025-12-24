-- ============================================
-- إصلاح سياسات RLS لجدول attendance_points
-- المشكلة: لا توجد سياسة INSERT مما يمنع trigger من إدراج النقاط
-- ============================================

-- 1. إضافة سياسة INSERT للسماح للنظام/المستخدمين بإدراج النقاط
DROP POLICY IF EXISTS "System can award points" ON attendance_points;
CREATE POLICY "System can award points"
ON attendance_points FOR INSERT TO authenticated
WITH CHECK (
  -- السماح بإدراج نقاط للمستخدم الحالي (من خلال trigger)
  user_id = auth.uid()
  OR
  -- السماح للمشرفين بإدراج نقاط يدوياً
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- 2. إضافة سياسة UPDATE للمشرفين فقط
DROP POLICY IF EXISTS "Admins can update points" ON attendance_points;
CREATE POLICY "Admins can update points"
ON attendance_points FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- 3. إضافة سياسة DELETE للمشرفين فقط
DROP POLICY IF EXISTS "Admins can delete points" ON attendance_points;
CREATE POLICY "Admins can delete points"
ON attendance_points FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- 4. تحديث سياسة SELECT الموجودة (للتأكد من وجودها)
DROP POLICY IF EXISTS "Users can view own points" ON attendance_points;
CREATE POLICY "Users can view own points"
ON attendance_points FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- 5. تحديث دالة award_attendance_points لتعمل بصلاحيات SECURITY DEFINER
-- هذا يضمن عمل الـ trigger حتى مع RLS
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
-- التحقق من السياسات
-- ============================================
-- SELECT * FROM pg_policies WHERE tablename = 'attendance_points';

-- ============================================
-- ملاحظة: قم بتنفيذ هذا الكود في Supabase SQL Editor
-- ============================================
