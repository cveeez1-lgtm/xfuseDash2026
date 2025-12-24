-- فحص جميع الـ Policies على جميع الجداول المتعلقة بالمحادثات

-- 1. جدول conversations
SELECT
    'conversations' as table_name,
    policyname,
    cmd as operation,
    qual as using_clause,
    with_check
FROM pg_policies
WHERE tablename = 'conversations'
ORDER BY cmd, policyname;

-- فاصل
SELECT '---' as separator;

-- 2. جدول conversation_participants
SELECT
    'conversation_participants' as table_name,
    policyname,
    cmd as operation,
    qual as using_clause,
    with_check
FROM pg_policies
WHERE tablename = 'conversation_participants'
ORDER BY cmd, policyname;

-- فاصل
SELECT '---' as separator;

-- 3. جدول messages
SELECT
    'messages' as table_name,
    policyname,
    cmd as operation,
    qual as using_clause,
    with_check
FROM pg_policies
WHERE tablename = 'messages'
ORDER BY cmd, policyname;

-- فاصل
SELECT '---' as separator;

-- 4. التحقق من RLS مفعل
SELECT
    tablename,
    CASE
        WHEN rowsecurity THEN 'RLS Enabled'
        ELSE 'RLS Disabled'
    END as rls_status
FROM pg_tables
WHERE tablename IN ('conversations', 'conversation_participants', 'messages')
AND schemaname = 'public';
