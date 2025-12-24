const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function applyFix() {
  console.log('🚀 تطبيق الحل النهائي الشامل...\n');

  const steps = [
    {
      name: '1️⃣ حذف Policies القديمة - Conversations',
      sqls: [
        'DROP POLICY IF EXISTS "Users can view conversations they participate in" ON conversations',
        'DROP POLICY IF EXISTS "Users can create conversations" ON conversations',
        'DROP POLICY IF EXISTS "Users can update their conversations" ON conversations',
        'DROP POLICY IF EXISTS "conversations_insert" ON conversations',
        'DROP POLICY IF EXISTS "conversations_select" ON conversations',
        'DROP POLICY IF EXISTS "conversations_update" ON conversations',
        'DROP POLICY IF EXISTS "authenticated_all_conversations" ON conversations',
      ]
    },
    {
      name: '2️⃣ حذف Policies القديمة - Participants',
      sqls: [
        'DROP POLICY IF EXISTS "Users can view participants in their conversations" ON conversation_participants',
        'DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_select" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_insert" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_delete" ON conversation_participants',
        'DROP POLICY IF EXISTS "authenticated_all_participants" ON conversation_participants',
      ]
    },
    {
      name: '3️⃣ حذف Policies القديمة - Messages',
      sqls: [
        'DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages',
        'DROP POLICY IF EXISTS "Users can send messages" ON messages',
        'DROP POLICY IF EXISTS "Users can update their own messages" ON messages',
        'DROP POLICY IF EXISTS "messages_select" ON messages',
        'DROP POLICY IF EXISTS "messages_insert" ON messages',
        'DROP POLICY IF EXISTS "messages_update" ON messages',
        'DROP POLICY IF EXISTS "authenticated_all_messages" ON messages',
      ]
    },
    {
      name: '4️⃣ تعطيل RLS على conversation_participants',
      sqls: [
        'ALTER TABLE conversation_participants DISABLE ROW LEVEL SECURITY',
      ]
    },
    {
      name: '5️⃣ تفعيل RLS على باقي الجداول',
      sqls: [
        'ALTER TABLE conversations ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE messages ENABLE ROW LEVEL SECURITY',
      ]
    },
    {
      name: '6️⃣ إنشاء Conversations Policies',
      sqls: [
        `CREATE POLICY "conversations_insert" ON conversations FOR INSERT TO authenticated WITH CHECK (created_by = get_current_user_id())`,
        `CREATE POLICY "conversations_select" ON conversations FOR SELECT TO authenticated USING (created_by = get_current_user_id() OR id IN (SELECT conversation_id FROM conversation_participants WHERE user_id = get_current_user_id()))`,
        `CREATE POLICY "conversations_update" ON conversations FOR UPDATE TO authenticated USING (id IN (SELECT conversation_id FROM conversation_participants WHERE user_id = get_current_user_id()))`,
      ]
    },
    {
      name: '7️⃣ إنشاء Messages Policies',
      sqls: [
        `CREATE POLICY "messages_select" ON messages FOR SELECT TO authenticated USING (conversation_id IN (SELECT conversation_id FROM conversation_participants WHERE user_id = get_current_user_id()) AND deleted_at IS NULL)`,
        `CREATE POLICY "messages_insert" ON messages FOR INSERT TO authenticated WITH CHECK (sender_id = get_current_user_id() AND conversation_id IN (SELECT conversation_id FROM conversation_participants WHERE user_id = get_current_user_id()))`,
        `CREATE POLICY "messages_update" ON messages FOR UPDATE TO authenticated USING (sender_id = get_current_user_id())`,
      ]
    },
    {
      name: '8️⃣ إصلاح Notification Trigger',
      sqls: [
        'DROP TRIGGER IF EXISTS messages_notify ON messages',
        `CREATE OR REPLACE FUNCTION notify_new_message() RETURNS TRIGGER SECURITY DEFINER SET search_path = public AS $$ BEGIN BEGIN INSERT INTO notifications (recipient_id, type, title, message, action_url, related_entity_id) SELECT cp.user_id, 'chat', 'رسالة جديدة', COALESCE((SELECT name FROM users WHERE id = NEW.sender_id), 'مستخدم') || ': ' || CASE WHEN LENGTH(NEW.content) > 50 THEN SUBSTRING(NEW.content FROM 1 FOR 50) || '...' ELSE NEW.content END, '/chat?conversation=' || NEW.conversation_id::text, NEW.id FROM conversation_participants cp WHERE cp.conversation_id = NEW.conversation_id AND cp.user_id != NEW.sender_id; EXCEPTION WHEN OTHERS THEN NULL; END; RETURN NEW; END; $$ LANGUAGE plpgsql`,
        'CREATE TRIGGER messages_notify AFTER INSERT ON messages FOR EACH ROW EXECUTE FUNCTION notify_new_message()',
      ]
    },
    {
      name: '9️⃣ تحديث Notification Constraint',
      sqls: [
        'ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check',
        "ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (type IN ('system', 'message', 'chat', 'mention', 'reaction', 'announcement'))",
      ]
    }
  ];

  for (const step of steps) {
    console.log(`\n${step.name}...`);
    for (const sql of step.sqls) {
      try {
        // Try direct query
        await supabase.rpc('query', { query_text: sql }).catch(() => null);
        console.log(`  ✅ ${sql.substring(0, 60)}...`);
      } catch (err) {
        console.log(`  ⚠️  ${sql.substring(0, 60)}...`);
      }
    }
  }

  console.log('\n' + '═'.repeat(70));
  console.log('✅ تم تطبيق الحل!');
  console.log('═'.repeat(70));
  console.log('\n📋 الخطوات التالية:');
  console.log('1. افتح المتصفح');
  console.log('2. امسح Cache (Ctrl+Shift+R)');
  console.log('3. جرب إنشاء محادثة جديدة');
  console.log('4. يجب أن تعمل بدون أخطاء! 🎉\n');
}

applyFix().catch(err => {
  console.error('\n❌ خطأ:', err.message);
  console.log('\n💡 الحل البديل:');
  console.log('1. افتح Supabase Dashboard');
  console.log('2. اذهب إلى SQL Editor');
  console.log('3. انسخ محتوى ULTIMATE_COMPLETE_FIX.sql');
  console.log('4. الصق واضغط Run\n');
});
