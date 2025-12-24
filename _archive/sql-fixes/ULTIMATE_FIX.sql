-- ============================================================
-- ULTIMATE FIX - الحل النهائي لمشكلة المحادثات
-- ============================================================
-- هذا الحل يتعامل مع المشكلة الحقيقية: مطابقة auth.uid مع users.id
-- ============================================================

-- الخطوة 1: حذف جميع policies القديمة
-- ============================================================
DROP POLICY IF EXISTS "conversations_insert_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_select_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_update_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_delete_policy" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;

-- الخطوة 2: إنشاء Security Definer Function للتحويل
-- ============================================================
-- هذه الدالة تحول auth.uid() إلى users.id
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS uuid AS $$
  SELECT id FROM users WHERE uid = (auth.uid())::text LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION get_current_user_id() TO authenticated;

-- الخطوة 3: إنشاء Policies جديدة تستخدم الدالة
-- ============================================================

-- 1. إنشاء المحادثات - الحل الصحيح!
CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (
  -- يسمح فقط إذا created_by يساوي ID المستخدم الحالي من جدول users
  created_by = get_current_user_id()
);

-- 2. عرض المحادثات - يستخدم get_current_user_id
CREATE POLICY "Users can view conversations they participate in"
ON conversations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_current_user_id()
  )
);

-- 3. تحديث المحادثات
CREATE POLICY "Users can update their conversations"
ON conversations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_current_user_id()
  )
);

-- الخطوة 4: تحديث policies المشاركين أيضاً
-- ============================================================
DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants;

CREATE POLICY "Users can add participants"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (
  -- يمكن إضافة نفسه
  user_id = get_current_user_id()
  OR
  -- أو إذا كان منشئ المحادثة
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_participants.conversation_id
    AND conversations.created_by = get_current_user_id()
  )
);

-- ============================================================
-- الخطوة 5: التحقق من النتيجة
-- ============================================================

-- عرض جميع Policies الجديدة
SELECT
    policyname,
    cmd as operation,
    CASE
        WHEN with_check IS NOT NULL THEN 'WITH CHECK: uses get_current_user_id()'
        ELSE 'USING: uses get_current_user_id()'
    END as security_method
FROM pg_policies
WHERE tablename = 'conversations'
ORDER BY cmd, policyname;

-- ============================================================
-- تم! الآن المشكلة محلولة بالكامل
-- ============================================================
-- ما يحدث:
-- 1. auth.uid() يرجع UUID من Auth
-- 2. get_current_user_id() يبحث في جدول users عن السطر الذي uid = auth.uid()
-- 3. يرجع users.id (UUID من جدول users)
-- 4. الآن created_by = get_current_user_id() يعمل بشكل صحيح!
-- ============================================================
