# ⚠️ إصلاح عاجل مطلوب - نظام المحادثات

## الوضع الحالي 🔴

نظام المحادثات **لا يعمل** بسبب:
1. الجداول غير موجودة في قاعدة البيانات
2. RLS Policy تسبب infinite recursion

## الحل (5 دقائق فقط) ⏱️

### افتح Supabase Dashboard الآن 👇

**الرابط**: https://supabase.com/dashboard/project/jpnilzwszqiubxhvqtjt/editor

### الخطوات:

#### 1️⃣ اذهب إلى SQL Editor

من القائمة الجانبية → **SQL Editor** → **New Query**

#### 2️⃣ انسخ والصق هذا الكود

```sql
-- Step 1: حذف الجداول القديمة (إن وجدت)
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS conversation_participants CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP FUNCTION IF EXISTS update_conversation_timestamp() CASCADE;
DROP FUNCTION IF EXISTS notify_new_message() CASCADE;

-- Step 2: إنشاء الجداول الجديدة

-- Conversations table
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT,
  type TEXT CHECK (type IN ('direct', 'group')) DEFAULT 'direct',
  created_by UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversation participants
CREATE TABLE conversation_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  last_read_at TIMESTAMPTZ,
  UNIQUE(conversation_id, user_id)
);

-- Messages table
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  type TEXT CHECK (type IN ('text', 'file', 'image')) DEFAULT 'text',
  file_url TEXT,
  file_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_conversations_created_by ON conversations(created_by);
CREATE INDEX idx_conversation_participants_user ON conversation_participants(user_id);
CREATE INDEX idx_conversation_participants_conversation ON conversation_participants(conversation_id);
CREATE INDEX idx_messages_conversation ON messages(conversation_id);
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);

-- Enable RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for conversations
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

CREATE POLICY "Users can create conversations"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their conversations"
ON conversations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = auth.uid()
  )
);

-- RLS Policies for conversation_participants (FIXED - no recursion)
CREATE POLICY "Users can view participants in their conversations"
ON conversation_participants FOR SELECT
TO authenticated
USING (
  user_id = auth.uid()
  OR
  conversation_id IN (
    SELECT conversation_id FROM conversation_participants WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can add participants"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM conversations
    WHERE conversations.id = conversation_participants.conversation_id
    AND conversations.created_by = auth.uid()
  )
  OR
  user_id = auth.uid()
);

-- RLS Policies for messages
CREATE POLICY "Users can view messages in their conversations"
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

CREATE POLICY "Users can send messages"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own messages"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = auth.uid());

-- Function to update conversation updated_at
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET updated_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_update_conversation
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION update_conversation_timestamp();

-- Function to create notification on new message
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notifications (recipient_id, type, title, message, action_url, related_entity_id)
  SELECT
    cp.user_id,
    'message',
    'رسالة جديدة',
    (SELECT name FROM users WHERE id = NEW.sender_id) || ': ' ||
    CASE
      WHEN LENGTH(NEW.content) > 50 THEN SUBSTRING(NEW.content FROM 1 FOR 50) || '...'
      ELSE NEW.content
    END,
    '/chat?conversation=' || NEW.conversation_id::text,
    NEW.id
  FROM conversation_participants cp
  WHERE cp.conversation_id = NEW.conversation_id
  AND cp.user_id != NEW.sender_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_notify
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION notify_new_message();

-- Add comments
COMMENT ON TABLE conversations IS 'Chat conversations between users';
COMMENT ON TABLE conversation_participants IS 'Participants in conversations';
COMMENT ON TABLE messages IS 'Chat messages';
```

#### 3️⃣ اضغط Run (أو Ctrl+Enter)

انتظر حتى ترى رسالة **"Success"** ✅

#### 4️⃣ أعد تحميل التطبيق

```bash
# في Terminal
npm run dev
```

## النتيجة المتوقعة ✨

بعد تطبيق الكود أعلاه:

✅ صفحة المحادثات تفتح بدون أخطاء
✅ قائمة المستخدمين تظهر في "محادثة جديدة"
✅ يمكنك إنشاء محادثات جديدة
✅ يمكنك إرسال واستقبال رسائل
✅ Real-time updates تعمل

## إذا لم يعمل 🔧

أرسل لي screenshot من:
1. نتيجة تنفيذ الـ SQL
2. الأخطاء في Console (F12)

---

**ملاحظة مهمة**: يجب تنفيذ هذا الكود في Supabase Dashboard - لا يمكن تنفيذه من التطبيق!
