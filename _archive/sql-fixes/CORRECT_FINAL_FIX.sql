-- ============================================================
-- الحل النهائي الصحيح - بناءً على البحث المكثف
-- ============================================================
-- المشكلة: .select() بعد .insert() يتطلب SELECT policy
-- لكن SELECT policy تفشل لأن conversation_participants لم يُنشأ بعد!
-- ============================================================

-- الخطوة 1: حذف جميع Policies
DROP POLICY IF EXISTS "conv_select" ON conversations;
DROP POLICY IF EXISTS "conv_insert" ON conversations;
DROP POLICY IF EXISTS "conv_update" ON conversations;
DROP POLICY IF EXISTS "part_select" ON conversation_participants;
DROP POLICY IF EXISTS "part_insert" ON conversation_participants;
DROP POLICY IF EXISTS "part_delete" ON conversation_participants;
DROP POLICY IF EXISTS "msg_select" ON messages;
DROP POLICY IF EXISTS "msg_insert" ON messages;
DROP POLICY IF EXISTS "msg_update" ON messages;

-- الخطوة 2: Policies for Conversations (تسمح بقراءة ما أنشأه المستخدم)
-- ============================================================

-- INSERT: السماح لأي مستخدم مصادق
CREATE POLICY "conversations_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (true);

-- SELECT: السماح برؤية المحادثات التي أنشأها أو مشارك فيها
CREATE POLICY "conversations_select"
ON conversations FOR SELECT
TO authenticated
USING (
  created_by = auth.uid()  -- يمكنه رؤية ما أنشأه
  OR
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = auth.uid()
  )
);

-- UPDATE: فقط المشاركين
CREATE POLICY "conversations_update"
ON conversations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = auth.uid()
  )
);

-- الخطوة 3: Policies for Participants (بسيطة)
-- ============================================================

CREATE POLICY "participants_all"
ON conversation_participants FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- الخطوة 4: Policies for Messages
-- ============================================================

CREATE POLICY "messages_select"
ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = auth.uid()
  )
  AND deleted_at IS NULL
);

CREATE POLICY "messages_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = auth.uid()
  )
);

CREATE POLICY "messages_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = auth.uid());

-- ============================================================
-- تم! الآن يعمل بشكل صحيح
-- ============================================================
-- السبب:
-- 1. INSERT policy يسمح بالإنشاء
-- 2. SELECT policy يسمح برؤية ما أنشأه (created_by = auth.uid())
-- 3. بعد إضافة participants، يمكن رؤية المحادثة أيضاً
-- ============================================================
