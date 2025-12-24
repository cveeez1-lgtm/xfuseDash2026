-- ========================================
-- FIX ATTENDANCE RLS POLICIES
-- يجب تنفيذ هذا الملف في Supabase SQL Editor
-- ========================================

-- المشكلة:
-- الـ RLS policies كانت تقارن user_id مع auth.uid() مباشرة
-- لكن user_id في جدول attendance هو id من جدول users (ليس uid)
-- لذلك يجب استخدام subquery للحصول على id الصحيح

-- ========================================
-- 1. حذف السياسات القديمة
-- ========================================

DROP POLICY IF EXISTS "Users can view own attendance" ON attendance;
DROP POLICY IF EXISTS "Users can manage own attendance" ON attendance;
DROP POLICY IF EXISTS "Users can update own attendance" ON attendance;

-- ========================================
-- 2. إنشاء السياسات الصحيحة
-- ========================================

-- السماح للمستخدمين برؤية سجلاتهم فقط
CREATE POLICY "Users can view own attendance"
ON attendance FOR SELECT TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- السماح للمستخدمين بإنشاء سجلاتهم
CREATE POLICY "Users can manage own attendance"
ON attendance FOR INSERT TO authenticated
WITH CHECK (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- السماح للمستخدمين بتحديث سجلاتهم
CREATE POLICY "Users can update own attendance"
ON attendance FOR UPDATE TO authenticated
USING (
  user_id IN (
    SELECT id FROM users WHERE uid::text = auth.uid()::text
  )
);

-- ========================================
-- 3. رسالة النجاح
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ تم تحديث سياسات RLS بنجاح!';
  RAISE NOTICE 'الآن المستخدمون يمكنهم رؤية وإدارة سجلات الحضور الخاصة بهم فقط';
END $$;
