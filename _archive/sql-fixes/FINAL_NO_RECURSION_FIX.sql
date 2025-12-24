-- ============================================================
-- الحل النهائي - بدون Infinite Recursion
-- ============================================================
-- الحل: استخدام SECURITY DEFINER function + policies منفصلة
-- ============================================================

-- الخطوة 1: حذف جميع Policies القديمة
-- ============================================================
DROP POLICY IF EXISTS "authenticated_all_conversations" ON conversations;
DROP POLICY IF EXISTS "authenticated_all_participants" ON conversation_participants;
DROP POLICY IF EXISTS "authenticated_all_messages" ON messages;

-- الخطوة 2: إنشاء Security Definer Function
-- ============================================================
-- هذه الدالة تتجاوز RLS ولا تسبب recursion
CREATE OR REPLACE FUNCTION user_has_conversation_access(_conversation_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_id = _conversation_id
    AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION user_has_conversation_access(uuid) TO authenticated;

-- الخطوة 3: Policies for Conversations (بدون recursion)
-- ============================================================
CREATE POLICY "conv_select"
ON conversations FOR SELECT
TO authenticated
USING (user_has_conversation_access(id));

CREATE POLICY "conv_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "conv_update"
ON conversations FOR UPDATE
TO authenticated
USING (user_has_conversation_access(id));

-- الخطوة 4: Policies for Participants (بسيطة جداً - لا recursion)
-- ============================================================
CREATE POLICY "part_select"
ON conversation_participants FOR SELECT
TO authenticated
USING (user_id = auth.uid() OR user_has_conversation_access(conversation_id));

CREATE POLICY "part_insert"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "part_delete"
ON conversation_participants FOR DELETE
TO authenticated
USING (user_id = auth.uid());

-- الخطوة 5: Policies for Messages
-- ============================================================
CREATE POLICY "msg_select"
ON messages FOR SELECT
TO authenticated
USING (user_has_conversation_access(conversation_id) AND deleted_at IS NULL);

CREATE POLICY "msg_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (user_has_conversation_access(conversation_id));

CREATE POLICY "msg_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = auth.uid());

-- الخطوة 6: Indexes للأداء
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_conv_participants_user_conv
ON conversation_participants(user_id, conversation_id);

CREATE INDEX IF NOT EXISTS idx_messages_conv_deleted
ON messages(conversation_id, deleted_at);

-- ============================================================
-- تم! الآن لا يوجد infinite recursion
-- ============================================================
