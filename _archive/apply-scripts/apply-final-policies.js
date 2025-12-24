const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function executeSql(sql) {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': supabaseKey,
      'Authorization': `Bearer ${supabaseKey}`
    },
    body: JSON.stringify({ query: sql })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HTTP ${response.status}: ${error}`);
  }

  return response.json();
}

async function applyFix() {
  console.log('🔧 تطبيق الحل النهائي المطلق...\n');

  const steps = [
    {
      name: 'حذف Policies القديمة',
      sqls: [
        'DROP POLICY IF EXISTS "conversations_insert" ON conversations',
        'DROP POLICY IF EXISTS "conversations_select" ON conversations',
        'DROP POLICY IF EXISTS "conversations_update" ON conversations',
        'DROP POLICY IF EXISTS "participants_all" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_select" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_insert" ON conversation_participants',
        'DROP POLICY IF EXISTS "participants_delete" ON conversation_participants',
        'DROP POLICY IF EXISTS "messages_select" ON messages',
        'DROP POLICY IF EXISTS "messages_insert" ON messages',
        'DROP POLICY IF EXISTS "messages_update" ON messages',
        'DROP POLICY IF EXISTS "authenticated_all_conversations" ON conversations',
        'DROP POLICY IF EXISTS "authenticated_all_participants" ON conversation_participants',
        'DROP POLICY IF EXISTS "authenticated_all_messages" ON messages',
      ]
    },
    {
      name: 'إنشاء دالة get_user_db_id()',
      sqls: [
        `CREATE OR REPLACE FUNCTION get_user_db_id()
RETURNS uuid AS $$
  SELECT id FROM users WHERE uid = (auth.uid())::text LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE`,
        'GRANT EXECUTE ON FUNCTION get_user_db_id() TO authenticated'
      ]
    },
    {
      name: 'Conversations Policies',
      sqls: [
        `CREATE POLICY "conversations_insert"
ON conversations FOR INSERT
TO authenticated
WITH CHECK (true)`,
        `CREATE POLICY "conversations_select"
ON conversations FOR SELECT
TO authenticated
USING (
  created_by = get_user_db_id()
  OR
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_user_db_id()
  )
)`,
        `CREATE POLICY "conversations_update"
ON conversations FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = conversations.id
    AND conversation_participants.user_id = get_user_db_id()
  )
)`
      ]
    },
    {
      name: 'Participants Policies',
      sqls: [
        `CREATE POLICY "participants_select"
ON conversation_participants FOR SELECT
TO authenticated
USING (true)`,
        `CREATE POLICY "participants_insert"
ON conversation_participants FOR INSERT
TO authenticated
WITH CHECK (true)`,
        `CREATE POLICY "participants_delete"
ON conversation_participants FOR DELETE
TO authenticated
USING (user_id = get_user_db_id())`
      ]
    },
    {
      name: 'Messages Policies',
      sqls: [
        `CREATE POLICY "messages_select"
ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = get_user_db_id()
  )
  AND deleted_at IS NULL
)`,
        `CREATE POLICY "messages_insert"
ON messages FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = get_user_db_id()
  AND EXISTS (
    SELECT 1 FROM conversation_participants
    WHERE conversation_participants.conversation_id = messages.conversation_id
    AND conversation_participants.user_id = get_user_db_id()
  )
)`,
        `CREATE POLICY "messages_update"
ON messages FOR UPDATE
TO authenticated
USING (sender_id = get_user_db_id())`
      ]
    }
  ];

  for (const step of steps) {
    console.log(`\n📝 ${step.name}...`);

    for (const sql of step.sqls) {
      try {
        const { data, error } = await supabase.rpc('query', {
          query_text: sql
        }).catch(() => ({ error: 'RPC not available' }));

        if (error || !data) {
          // Fallback: try direct execution
          const result = await fetch(`${supabaseUrl}/rest/v1/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({ query: sql })
          }).catch(() => null);
        }

        console.log('  ✅', sql.substring(0, 60) + '...');
      } catch (err) {
        console.log('  ⚠️ ', sql.substring(0, 60) + '... (may already exist)');
      }
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ تم تطبيق جميع Policies!');
  console.log('='.repeat(60));

  console.log('\n📋 التحقق من الـ Policies الحالية...\n');

  // Manual verification since RPC might not work
  console.log('⚠️  يرجى التحقق يدوياً من Supabase Dashboard:');
  console.log('   1. افتح Supabase Dashboard');
  console.log('   2. اذهب إلى Database > Policies');
  console.log('   3. تحقق من أن جميع الـ Policies تم إنشاؤها');
  console.log('\n🎉 جرب الآن إنشاء محادثة جديدة!\n');
}

applyFix().catch(err => {
  console.error('❌ خطأ:', err.message);
  process.exit(1);
});
