-- Comprehensive Courses Management System Migration
-- This migration creates a complete courses system similar to accounts

-- ========================================
-- 1. DROP OLD COURSES TABLE AND RECREATE
-- ========================================

-- Drop the old courses table if it exists
DROP TABLE IF EXISTS course_enrollments CASCADE;
DROP TABLE IF EXISTS courses CASCADE;

-- ========================================
-- 2. CREATE NEW COURSES TABLE
-- ========================================

CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_image_url TEXT,
  course_name TEXT NOT NULL,
  course_link TEXT NOT NULL,
  course_type TEXT NOT NULL CHECK (course_type IN ('Paid', 'Free')),
  department TEXT NOT NULL CHECK (department IN ('Follow-up', 'Montage', 'Content Writing', 'Media Buyer', 'Management', 'Other')),
  course_price NUMERIC DEFAULT 0,
  subscription_duration TEXT,
  total_duration TEXT, -- مدة الكورس الإجمالية (مثل: 12 ساعة، 5 أيام)
  level TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')),
  category TEXT, -- الفئة (تسويق، تصميم، برمجة، إلخ)
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 3. CREATE COURSE ENROLLMENTS TABLE
-- ========================================

-- جدول لتتبع تسجيل الموظفين في الكورسات
CREATE TABLE course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ, -- تاريخ بدء الكورس
  completed_at TIMESTAMPTZ, -- تاريخ إنهاء الكورس
  status TEXT NOT NULL DEFAULT 'enrolled' CHECK (status IN ('enrolled', 'started', 'completed')),
  total_hours NUMERIC DEFAULT 0, -- إجمالي الساعات المستغرقة
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(course_id, user_id) -- موظف واحد لا يمكنه التسجيل في نفس الكورس مرتين
);

-- ========================================
-- 4. INDEXES FOR PERFORMANCE
-- ========================================

CREATE INDEX idx_courses_department ON courses(department);
CREATE INDEX idx_courses_course_type ON courses(course_type);
CREATE INDEX idx_courses_level ON courses(level);
CREATE INDEX idx_courses_created_at ON courses(created_at DESC);

CREATE INDEX idx_course_enrollments_course_id ON course_enrollments(course_id);
CREATE INDEX idx_course_enrollments_user_id ON course_enrollments(user_id);
CREATE INDEX idx_course_enrollments_status ON course_enrollments(status);
CREATE INDEX idx_course_enrollments_completed_at ON course_enrollments(completed_at);

-- ========================================
-- 5. ENABLE RLS
-- ========================================

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_enrollments ENABLE ROW LEVEL SECURITY;

-- ========================================
-- 6. RLS POLICIES FOR COURSES
-- ========================================

-- جميع المستخدمين يمكنهم مشاهدة جميع الكورسات
CREATE POLICY "Allow all authenticated users to view courses" ON courses
FOR SELECT TO authenticated
USING (true);

-- المدير فقط يمكنه إضافة كورسات
CREATE POLICY "Allow admins to insert courses" ON courses
FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- المدير فقط يمكنه تعديل الكورسات
CREATE POLICY "Allow admins to update courses" ON courses
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- المدير فقط يمكنه حذف الكورسات
CREATE POLICY "Allow admins to delete courses" ON courses
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- ========================================
-- 7. RLS POLICIES FOR COURSE ENROLLMENTS
-- ========================================

-- جميع المستخدمين يمكنهم مشاهدة تسجيلات الكورسات
CREATE POLICY "Allow all authenticated users to view enrollments" ON course_enrollments
FOR SELECT TO authenticated
USING (true);

-- الموظف يمكنه تسجيل نفسه في كورس
CREATE POLICY "Allow users to enroll themselves" ON course_enrollments
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

-- الموظف يمكنه تحديث تسجيله الخاص (بدء أو إنهاء الكورس)
CREATE POLICY "Allow users to update their own enrollments" ON course_enrollments
FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

-- المدير يمكنه تعديل أي تسجيل
CREATE POLICY "Allow admins to update any enrollment" ON course_enrollments
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- المدير يمكنه حذف أي تسجيل
CREATE POLICY "Allow admins to delete enrollments" ON course_enrollments
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users
    WHERE users.id = auth.uid()
    AND users.role = 'admin'
  )
);

-- ========================================
-- 8. FUNCTIONS
-- ========================================

-- دالة لحساب الساعات المستغرقة في الكورس
CREATE OR REPLACE FUNCTION calculate_course_hours(
  p_started_at TIMESTAMPTZ,
  p_completed_at TIMESTAMPTZ
) RETURNS NUMERIC AS $$
DECLARE
  v_hours NUMERIC;
BEGIN
  IF p_started_at IS NULL OR p_completed_at IS NULL THEN
    RETURN 0;
  END IF;

  -- حساب الفرق بالساعات
  v_hours := EXTRACT(EPOCH FROM (p_completed_at - p_started_at)) / 3600;

  -- تقريب إلى رقمين عشريين
  RETURN ROUND(v_hours, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- دالة لإرسال إشعار عند إنهاء كورس
CREATE OR REPLACE FUNCTION notify_admin_course_completion()
RETURNS TRIGGER AS $$
DECLARE
  v_course_name TEXT;
  v_user_name TEXT;
  v_admin_id UUID;
BEGIN
  -- التحقق من أن الكورس تم إنهاؤه
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN

    -- الحصول على اسم الكورس
    SELECT course_name INTO v_course_name
    FROM courses
    WHERE id = NEW.course_id;

    -- الحصول على اسم الموظف
    SELECT name INTO v_user_name
    FROM users
    WHERE id = NEW.user_id;

    -- إرسال إشعار لجميع المدراء
    FOR v_admin_id IN
      SELECT id FROM users WHERE role = 'admin'
    LOOP
      INSERT INTO notifications (
        type,
        title,
        message,
        recipient_id,
        related_entity_id,
        related_entity_type,
        sender_id,
        sender_name
      ) VALUES (
        'system',
        'إنهاء كورس تدريبي',
        v_user_name || ' أنهى كورس "' || v_course_name || '" في ' || ROUND(NEW.total_hours, 2) || ' ساعة',
        v_admin_id,
        NEW.course_id,
        'course',
        NEW.user_id,
        v_user_name
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- دالة لتحديث الساعات المستغرقة تلقائياً
CREATE OR REPLACE FUNCTION update_course_enrollment_hours()
RETURNS TRIGGER AS $$
BEGIN
  -- إذا تم إنهاء الكورس، احسب الساعات
  IF NEW.status = 'completed' AND NEW.completed_at IS NOT NULL AND NEW.started_at IS NOT NULL THEN
    NEW.total_hours := calculate_course_hours(NEW.started_at, NEW.completed_at);
  END IF;

  -- تحديث updated_at
  NEW.updated_at := NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- دالة لتحديث updated_at للكورسات
CREATE OR REPLACE FUNCTION update_courses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ========================================
-- 9. TRIGGERS
-- ========================================

-- تحديث updated_at للكورسات
DROP TRIGGER IF EXISTS update_courses_updated_at_trigger ON courses;
CREATE TRIGGER update_courses_updated_at_trigger
BEFORE UPDATE ON courses
FOR EACH ROW
EXECUTE FUNCTION update_courses_updated_at();

-- تحديث الساعات وإرسال الإشعارات عند إنهاء الكورس
DROP TRIGGER IF EXISTS update_enrollment_hours_trigger ON course_enrollments;
CREATE TRIGGER update_enrollment_hours_trigger
BEFORE INSERT OR UPDATE ON course_enrollments
FOR EACH ROW
EXECUTE FUNCTION update_course_enrollment_hours();

DROP TRIGGER IF EXISTS notify_course_completion_trigger ON course_enrollments;
CREATE TRIGGER notify_course_completion_trigger
AFTER INSERT OR UPDATE ON course_enrollments
FOR EACH ROW
EXECUTE FUNCTION notify_admin_course_completion();

-- ========================================
-- 10. STORAGE BUCKET FOR COURSE IMAGES
-- ========================================

-- إنشاء bucket لصور الكورسات
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('course_images', 'course_images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- سياسات الوصول للصور
DROP POLICY IF EXISTS "Allow authenticated users to upload course images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public to view course images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete course images" ON storage.objects;

CREATE POLICY "Allow authenticated users to upload course images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'course_images');

CREATE POLICY "Allow public to view course images" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'course_images');

CREATE POLICY "Allow authenticated users to delete course images" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'course_images');

-- ========================================
-- 11. COMMENTS
-- ========================================

COMMENT ON TABLE courses IS 'جدول الكورسات التدريبية للموظفين';
COMMENT ON TABLE course_enrollments IS 'جدول تسجيل الموظفين في الكورسات وتتبع تقدمهم';
COMMENT ON COLUMN courses.course_type IS 'نوع الكورس: Paid أو Free';
COMMENT ON COLUMN courses.department IS 'القسم المستهدف للكورس';
COMMENT ON COLUMN courses.level IS 'مستوى الكورس: beginner, intermediate, advanced';
COMMENT ON COLUMN courses.total_duration IS 'مدة الكورس الإجمالية (مثل: 12 ساعة)';
COMMENT ON COLUMN course_enrollments.total_hours IS 'إجمالي الساعات المستغرقة لإنهاء الكورس';
COMMENT ON COLUMN course_enrollments.status IS 'حالة التسجيل: enrolled, started, completed';
