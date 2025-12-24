-- ============================================================
-- DEBUG - فحص وإصلاح المشكلة
-- ============================================================

-- 1. فحص: هل الدالة تعمل وترجع قيمة؟
-- ============================================================
SELECT
    auth.uid() as auth_uid,
    get_current_user_id() as user_id_from_function,
    (SELECT id FROM users WHERE uid = (auth.uid())::text) as direct_query;

-- 2. فحص: ماذا يوجد في جدول users؟
-- ============================================================
SELECT id, uid, name, email
FROM users
WHERE uid = (auth.uid())::text;

-- 3. الحل البديل: إلغاء RLS مؤقتاً للاختبار
-- ============================================================
-- ⚠️ هذا للاختبار فقط - احذفه بعد نجاح الاختبار!

DROP POLICY IF EXISTS "Users can create conversations" ON conversations;

-- Policy مؤقت بدون قيود
CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (true); -- يسمح لأي مستخدم مصادق

-- ============================================================
-- 4. بعد الاختبار، احذف Policy المؤقت وطبق الصحيح
-- ============================================================
-- إذا نجح الاختبار، نفذ هذا:
/*
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;

CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (
  created_by IN (
    SELECT id FROM users WHERE uid = (auth.uid())::text
  )
);
*/
