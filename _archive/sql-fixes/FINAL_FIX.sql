-- ============================================================
-- FINAL FIX - حذف Policies المكررة والقديمة
-- ============================================================
-- نفذ هذا في Supabase SQL Editor
-- ============================================================

-- حذف جميع policies القديمة المكررة
DROP POLICY IF EXISTS "conversations_insert_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_select_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_update_policy" ON conversations;
DROP POLICY IF EXISTS "conversations_delete_policy" ON conversations;

-- التأكد من وجود الـ policy الصحيح فقط
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;

-- إنشاء policies جديدة صحيحة

-- 1. إنشاء المحادثات (FIX الأساسي)
CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

-- 2. عرض المحادثات
CREATE POLICY "Users can view conversations they participate in"
ON conversations FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = auth.uid()
  )
);

-- 3. تحديث المحادثات
CREATE POLICY "Users can update their conversations"
ON conversations FOR UPDATE
TO authenticated
USING (
  is_conversation_participant(auth.uid(), id)
);

-- ============================================================
-- التحقق من النتيجة
-- ============================================================

-- عرض جميع policies على conversations
SELECT
    policyname,
    cmd as operation,
    CASE
        WHEN qual IS NOT NULL THEN 'USING: ' || left(qual, 50)
        ELSE 'No USING clause'
    END as using_clause,
    CASE
        WHEN with_check IS NOT NULL THEN 'WITH CHECK: ' || left(with_check, 50)
        ELSE 'No WITH CHECK'
    END as check_clause
FROM pg_policies
WHERE tablename = 'conversations'
ORDER BY cmd, policyname;
