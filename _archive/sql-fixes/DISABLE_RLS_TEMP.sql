-- ============================================================
-- تعطيل RLS مؤقتاً للاختبار
-- ============================================================
-- ⚠️ هذا للاختبار فقط! لا تتركه في Production!
-- ============================================================

-- تعطيل RLS على جدول conversations
ALTER TABLE conversations DISABLE ROW LEVEL SECURITY;

-- تعطيل RLS على جدول conversation_participants
ALTER TABLE conversation_participants DISABLE ROW LEVEL SECURITY;

-- تعطيل RLS على جدول messages
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;

-- التحقق
SELECT
    tablename,
    CASE
        WHEN rowsecurity THEN '🔒 RLS Enabled'
        ELSE '🔓 RLS Disabled'
    END as status
FROM pg_tables
WHERE tablename IN ('conversations', 'conversation_participants', 'messages')
AND schemaname = 'public';

-- ============================================================
-- بعد الاختبار، أعد تفعيل RLS بهذا:
-- ============================================================
/*
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
*/
