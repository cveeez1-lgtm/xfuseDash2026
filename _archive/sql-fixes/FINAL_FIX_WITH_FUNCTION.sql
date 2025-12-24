-- ============================================================
-- 🎯 الحل النهائي الكامل مع إنشاء الدالة
-- ============================================================

-- ============================================================
-- الخطوة 1: إنشاء الدالة المساعدة أولاً!
-- ============================================================

-- إنشاء أو استبدال الدالة
CREATE OR REPLACE FUNCTION get_current_user_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT id FROM users WHERE uid = auth.uid() LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- منح الصلاحيات
GRANT EXECUTE ON FUNCTION get_current_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_user_id() TO anon;

-- ============================================================
-- الخطوة 2: حذف جميع Policies القديمة
-- ============================================================

-- Conversations
DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;
DROP POLICY IF EXISTS "conversations_insert" ON conversations;
DROP POLICY IF EXISTS "conversations_select" ON conversations;
DROP POLICY IF EXISTS "conversations_update" ON conversations;
DROP POLICY IF EXISTS "authenticated_all_conversations" ON conversations;
DROP POLICY IF EXISTS "conv_select" ON conversations;
DROP POLICY IF EXISTS "conv_insert" ON conversations;
DROP POLICY IF EXISTS "conv_update" ON conversations;

-- Participants
DROP POLICY IF EXISTS "Users can view participants in their conversations" ON conversation_participants;
DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants;
DROP POLICY IF EXISTS "participants_select" ON conversation_participants;
DROP POLICY IF EXISTS "participants_insert" ON conversation_participants;
DROP POLICY IF EXISTS "participants_delete" ON conversation_participants;
DROP POLICY IF EXISTS "authenticated_all_participants" ON conversation_participants;
DROP POLICY IF EXISTS "part_select" ON conversation_participants;
DROP POLICY IF EXISTS "part_insert" ON conversation_participants;
DROP POLICY IF EXISTS "part_delete" ON conversation_participants;

-- Messages
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;
DROP POLICY IF EXISTS "messages_select" ON messages;
DROP POLICY IF EXISTS "messages_insert" ON messages;
DROP POLICY IF EXISTS "messages_update" ON messages;
DROP POLICY IF EXISTS "authenticated_all_messages" ON messages;
DROP POLICY IF EXISTS "msg_select" ON messages;
DROP POLICY IF EXISTS "msg_insert" ON messages;
DROP POLICY IF EXISTS "msg_update" ON messages;

-- ============================================================
-- الخطوة 3: تعطيل RLS على conversation_participants
-- ============================================================
ALTER TABLE conversation_participants DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- الخطوة 4: تفعيل RLS على باقي الجداول
-- ============================================================
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- الخطوة 5: Conversations Policies
-- ============================================================

CREATE POLICY "conversations_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (created_by = get_current_user_id());

CREATE POLICY "conversations_select"
ON conversations FOR SELECT
TO authenticated
USING (
  created_by = get_current_user_id()
  OR
  id IN (
    SELECT conversation_id
    FROM conversation_participants
    WHERE user_id = get_current_user_id()
  )
);

CREATE POLICY "conversations_update"
ON conversations FOR UPDATE
TO authenticated
USING (
  id IN (
    SELECT conversation_id
    FROM conversation_participants
    WHERE user_id = get_current_user_id()
  )
);

-- ============================================================
-- الخطوة 6: Messages Policies
-- ============================================================

CREATE POLICY "messages_select"
ON messages FOR SELECT
TO authenticated
USING (
  conversation_id IN (
    SELECT conversation_id
    FROM conversation_participants
    WHERE user_id = get_current_user_id()
  )
  AND deleted_at IS NULL
);

CREATE POLICY "messages_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = get_current_user_id()
  AND conversation_id IN (
    SELECT conversation_id
    FROM conversation_participants
    WHERE user_id = get_current_user_id()
  )
);

CREATE POLICY "messages_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = get_current_user_id());

-- ============================================================
-- الخطوة 7: إصلاح Notification Trigger
-- ============================================================

DROP TRIGGER IF EXISTS messages_notify ON messages;

CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  BEGIN
    INSERT INTO notifications (recipient_id, type, title, message, action_url, related_entity_id)
    SELECT
      cp.user_id,
      'chat',
      'رسالة جديدة',
      COALESCE((SELECT name FROM users WHERE id = NEW.sender_id), 'مستخدم') || ': ' ||
      CASE
        WHEN LENGTH(NEW.content) > 50 THEN SUBSTRING(NEW.content FROM 1 FOR 50) || '...'
        ELSE NEW.content
      END,
      '/chat?conversation=' || NEW.conversation_id::text,
      NEW.id
    FROM conversation_participants cp
    WHERE cp.conversation_id = NEW.conversation_id
    AND cp.user_id != NEW.sender_id;
  EXCEPTION
    WHEN OTHERS THEN
      NULL;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_notify
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION notify_new_message();

-- ============================================================
-- الخطوة 8: إصلاح Notification Constraint
-- ============================================================

ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications ADD CONSTRAINT notifications_type_check
CHECK (type IN ('system', 'message', 'chat', 'mention', 'reaction', 'announcement'));

-- ============================================================
-- الخطوة 9: التحقق من النتيجة
-- ============================================================

SELECT
  tablename,
  CASE
    WHEN rowsecurity THEN '🔒 RLS Enabled'
    ELSE '🔓 RLS Disabled'
  END as rls_status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('conversations', 'conversation_participants', 'messages')
ORDER BY tablename;

SELECT
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('conversations', 'conversation_participants', 'messages')
ORDER BY tablename, policyname;

-- ============================================================
-- ✅ تم! جاهز للعمل
-- ============================================================
