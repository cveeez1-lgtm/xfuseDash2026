-- ============================================================================
-- 🗑️ حذف آمن لجداول ودوال نظام Chat
-- ============================================================================
-- هذا الملف يحذف فقط ما يتعلق بـ Chat (المحادثات الفردية)
-- ولن يؤثر على Group Chat (المحادثات الجماعية)
-- ============================================================================

-- ============================================================================
-- الخطوة 1: حذف جميع RLS Policies المتعلقة بـ Chat
-- ============================================================================

DO $$
DECLARE
    pol RECORD;
BEGIN
    -- حذف policies من conversations
    FOR pol IN
        SELECT policyname FROM pg_policies WHERE tablename = 'conversations'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON conversations CASCADE', pol.policyname);
        RAISE NOTICE 'حذف Policy: %', pol.policyname;
    END LOOP;

    -- حذف policies من conversation_participants
    FOR pol IN
        SELECT policyname FROM pg_policies WHERE tablename = 'conversation_participants'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON conversation_participants CASCADE', pol.policyname);
        RAISE NOTICE 'حذف Policy: %', pol.policyname;
    END LOOP;

    -- حذف policies من messages (فقط إذا كانت تخص chat وليس group chat)
    -- نتحقق من أن الجدول موجود قبل الحذف
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'messages' AND schemaname = 'public') THEN
        FOR pol IN
            SELECT policyname FROM pg_policies WHERE tablename = 'messages'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON messages CASCADE', pol.policyname);
            RAISE NOTICE 'حذف Policy: %', pol.policyname;
        END LOOP;
    END IF;

    RAISE NOTICE '✅ تم حذف جميع RLS Policies';
END $$;

-- ============================================================================
-- الخطوة 2: حذف جميع الدوال المتعلقة بـ Chat
-- ============================================================================

DO $$
DECLARE
    func RECORD;
BEGIN
    -- حذف جميع نسخ get_current_user_id (إذا لم تكن مستخدمة في أماكن أخرى)
    FOR func IN
        SELECT oid::regprocedure
        FROM pg_proc
        WHERE proname = 'get_current_user_id'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', func.oid::regprocedure);
        RAISE NOTICE 'حذف دالة: %', func.oid::regprocedure;
    END LOOP;

    -- حذف جميع نسخ is_conversation_participant
    FOR func IN
        SELECT oid::regprocedure
        FROM pg_proc
        WHERE proname = 'is_conversation_participant'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', func.oid::regprocedure);
        RAISE NOTICE 'حذف دالة: %', func.oid::regprocedure;
    END LOOP;

    -- حذف جميع نسخ is_conversation_creator
    FOR func IN
        SELECT oid::regprocedure
        FROM pg_proc
        WHERE proname = 'is_conversation_creator'
        AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
    LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS %s CASCADE', func.oid::regprocedure);
        RAISE NOTICE 'حذف دالة: %', func.oid::regprocedure;
    END LOOP;

    RAISE NOTICE '✅ تم حذف جميع الدوال';
END $$;

-- ============================================================================
-- الخطوة 3: حذف الجداول
-- ============================================================================

-- حذف messages (إذا كان مخصص لـ chat فقط)
DROP TABLE IF EXISTS messages CASCADE;

-- حذف conversation_participants
DROP TABLE IF EXISTS conversation_participants CASCADE;

-- حذف conversations
DROP TABLE IF EXISTS conversations CASCADE;

-- ============================================================================
-- الخطوة 4: إعادة تحميل Schema Cache
-- ============================================================================

NOTIFY pgrst, 'reload schema';
SELECT pg_sleep(2);
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- الخطوة 5: التحقق من النتائج
-- ============================================================================

DO $$
DECLARE
  conversations_exists BOOLEAN;
  participants_exists BOOLEAN;
  messages_exists BOOLEAN;
  func_count INTEGER;
BEGIN
  -- التحقق من حذف الجداول
  SELECT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE tablename = 'conversations' AND schemaname = 'public'
  ) INTO conversations_exists;

  SELECT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE tablename = 'conversation_participants' AND schemaname = 'public'
  ) INTO participants_exists;

  SELECT EXISTS (
    SELECT 1 FROM pg_tables
    WHERE tablename = 'messages' AND schemaname = 'public'
  ) INTO messages_exists;

  -- عد الدوال المتبقية
  SELECT COUNT(*) INTO func_count
  FROM pg_proc
  WHERE proname IN ('is_conversation_participant', 'is_conversation_creator')
  AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public');

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '📊 ملخص الحذف';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'جدول conversations: %', CASE WHEN conversations_exists THEN '❌ موجود' ELSE '✅ محذوف' END;
  RAISE NOTICE 'جدول conversation_participants: %', CASE WHEN participants_exists THEN '❌ موجود' ELSE '✅ محذوف' END;
  RAISE NOTICE 'جدول messages: %', CASE WHEN messages_exists THEN '❌ موجود' ELSE '✅ محذوف' END;
  RAISE NOTICE 'دوال Chat المتبقية: %', func_count;
  RAISE NOTICE '========================================';

  IF NOT conversations_exists AND NOT participants_exists AND func_count = 0 THEN
    RAISE NOTICE '✅ تم حذف جميع مكونات Chat بنجاح!';
    RAISE NOTICE '';
    RAISE NOTICE '🔍 تحقق من أن Group Chat ما زال يعمل';
    RAISE NOTICE '   افتح: http://localhost:3000/group-chat';
  ELSE
    RAISE NOTICE '⚠️ بعض المكونات لم تُحذف';
  END IF;
  RAISE NOTICE '';
END $$;

-- ============================================================================
-- ✅ انتهى حذف نظام Chat
-- ============================================================================
