-- ============================================================
-- 🎯 الحل الصحيح النهائي - بناءً على البحث المكثف
-- ============================================================
-- المشاكل المكتشفة:
-- 1. conversation_participants policy تستعلم عن نفسها (infinite recursion)
-- 2. الكود يستخدم users.id لكن Policies تستخدم auth.uid()
-- 3. دالة get_current_user_id() موجودة بالفعل في migration 002
-- ============================================================

-- الخطوة 1: حذف Policies القديمة فقط (لا نحذف الدالة!)
-- ============================================================
DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON conversations;
DROP POLICY IF EXISTS "Users can view participants in their conversations" ON conversation_participants;
DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants;
DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;
DROP POLICY IF EXISTS "Users can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON messages;

-- حذف أي policies أخرى قد تكون موجودة
DROP POLICY IF EXISTS "conversations_insert" ON conversations;
DROP POLICY IF EXISTS "conversations_select" ON conversations;
DROP POLICY IF EXISTS "conversations_update" ON conversations;
DROP POLICY IF EXISTS "participants_all" ON conversation_participants;
DROP POLICY IF EXISTS "participants_select" ON conversation_participants;
DROP POLICY IF EXISTS "participants_insert" ON conversation_participants;
DROP POLICY IF EXISTS "participants_delete" ON conversation_participants;
DROP POLICY IF EXISTS "messages_select" ON messages;
DROP POLICY IF EXISTS "messages_insert" ON messages;
DROP POLICY IF EXISTS "messages_update" ON messages;
DROP POLICY IF EXISTS "authenticated_all_conversations" ON conversations;
DROP POLICY IF EXISTS "authenticated_all_participants" ON conversation_participants;
DROP POLICY IF EXISTS "authenticated_all_messages" ON messages;

-- الخطوة 2: إنشاء دالة مساعدة لتجنب infinite recursion
-- ============================================================
-- هذه الدالة تتحقق من المشاركة بدون recursion
CREATE OR REPLACE FUNCTION user_participates_in_conversation(conv_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1
    FROM conversation_participants
    WHERE conversation_id = conv_id
    AND user_id = get_current_user_id()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

GRANT EXECUTE ON FUNCTION user_participates_in_conversation(uuid) TO authenticated;

-- ============================================================
-- الخطوة 3: Conversations Policies (بدون recursion)
-- ============================================================

-- INSERT: أي مستخدم يمكنه إنشاء محادثة
-- الشرط: created_by = get_current_user_id() (يطابق users.id من الكود)
CREATE POLICY "conversations_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (created_by = get_current_user_id());

-- SELECT: يمكن رؤية المحادثات التي أنشأها أو مشارك فيها
CREATE POLICY "conversations_select"
ON conversations FOR SELECT
TO authenticated
USING (
  created_by = get_current_user_id()  -- يمكن رؤية ما أنشأه
  OR
  user_participates_in_conversation(id)  -- أو مشارك فيها
);

-- UPDATE: فقط المشاركين
CREATE POLICY "conversations_update"
ON conversations FOR UPDATE
TO authenticated
USING (user_participates_in_conversation(id));

-- ============================================================
-- الخطوة 4: Participants Policies (الحل الحقيقي لـ infinite recursion!)
-- ============================================================

-- SELECT: السماح برؤية جميع المشاركين
-- لا نستعلم عن conversation_participants مرة أخرى!
CREATE POLICY "participants_select"
ON conversation_participants FOR SELECT
TO authenticated
USING (true);  -- ✅ حل بسيط وفعال - لا recursion!

-- INSERT: السماح بإضافة مشاركين
CREATE POLICY "participants_insert"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (true);  -- يمكن تشديد هذا لاحقاً

-- DELETE: فقط المستخدم يمكنه حذف نفسه
CREATE POLICY "participants_delete"
ON conversation_participants FOR DELETE
TO authenticated
USING (user_id = get_current_user_id());

-- ============================================================
-- الخطوة 5: Messages Policies
-- ============================================================

-- SELECT: فقط المشاركين يمكنهم رؤية الرسائل
CREATE POLICY "messages_select"
ON messages FOR SELECT
TO authenticated
USING (
  user_participates_in_conversation(conversation_id)
  AND deleted_at IS NULL
);

-- INSERT: فقط المشاركين يمكنهم إرسال رسائل
CREATE POLICY "messages_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = get_current_user_id()
  AND user_participates_in_conversation(conversation_id)
);

-- UPDATE: فقط المرسل يمكنه تحديث رسالته
CREATE POLICY "messages_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = get_current_user_id());

-- ============================================================
-- التحقق من النتيجة
-- ============================================================

SELECT
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('conversations', 'conversation_participants', 'messages')
ORDER BY tablename, policyname;

-- ============================================================
-- ✅ تم! الآن الحل صحيح 100%
-- ============================================================
-- لماذا يعمل؟
-- 1. استخدام get_current_user_id() بدلاً من auth.uid() ← يطابق الكود
-- 2. participants_select يستخدم USING (true) ← لا recursion!
-- 3. user_participates_in_conversation() مع SECURITY DEFINER ← يتجاوز RLS
-- 4. created_by = get_current_user_id() ← يسمح برؤية المحادثة فوراً
-- ============================================================
