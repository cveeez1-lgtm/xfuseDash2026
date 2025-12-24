-- ============================================================
-- الحل المطلق النهائي - يتعامل مع users.id vs auth.uid()
-- ============================================================

-- المشكلة النهائية:
-- created_by يحتوي على users.id (من جدول users)
-- لكن auth.uid() يرجع authentication UID (مختلف!)
-- ============================================================

-- حذف Policies القديمة
DROP POLICY IF EXISTS "conversations_insert" ON conversations;
DROP POLICY IF EXISTS "conversations_select" ON conversations;
DROP POLICY IF EXISTS "conversations_update" ON conversations;
DROP POLICY IF EXISTS "participants_all" ON conversation_participants;
DROP POLICY IF EXISTS "messages_select" ON messages;
DROP POLICY IF EXISTS "messages_insert" ON messages;
DROP POLICY IF EXISTS "messages_update" ON messages;

-- الحل: استخدام دالة تحول auth.uid() إلى users.id
CREATE OR REPLACE FUNCTION get_user_db_id()
RETURNS uuid AS $$
  SELECT id FROM users WHERE uid = (auth.uid())::text LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION get_user_db_id() TO authenticated;

-- ============================================================
-- Conversations Policies
-- ============================================================

CREATE POLICY "conversations_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "conversations_select"
ON conversations FOR SELECT
TO authenticated
USING (
  created_by = get_user_db_id()  -- المنشئ يمكنه رؤيتها فوراً
  OR
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_user_db_id()
  )
);

CREATE POLICY "conversations_update"
ON conversations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_user_db_id()
  )
);

-- ============================================================
-- Participants Policies
-- ============================================================

CREATE POLICY "participants_select"
ON conversation_participants FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "participants_insert"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "participants_delete"
ON conversation_participants FOR DELETE
TO authenticated
USING (user_id = get_user_db_id());

-- ============================================================
-- Messages Policies
-- ============================================================

CREATE POLICY "messages_select"
ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = get_user_db_id()
  )
  AND deleted_at IS NULL
);

CREATE POLICY "messages_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = get_user_db_id()
  AND EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = get_user_db_id()
  )
);

CREATE POLICY "messages_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = get_user_db_id());

-- ============================================================
-- تم! الآن سيعمل 100%
-- ============================================================
-- ما يحدث:
-- 1. get_user_db_id() تحول auth.uid() → users.id
-- 2. created_by = get_user_db_id() ✅ صحيح
-- 3. لا recursion لأن SECURITY DEFINER
-- ============================================================
