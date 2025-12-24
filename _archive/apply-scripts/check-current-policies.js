const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function checkPolicies() {
  console.log('🔍 فحص Policies الحالية...\n');

  const { data: policies, error } = await supabase
    .from('pg_policies')
    .select('schemaname, tablename, policyname, cmd, qual, with_check')
    .in('tablename', ['conversations', 'conversation_participants', 'messages'])
    .order('tablename')
    .order('policyname');

  if (error) {
    console.log('لا يمكن الوصول مباشرة، جرب طريقة أخرى...\n');

    // Try to check via raw query if we have such function
    const tables = ['conversations', 'conversation_participants', 'messages'];

    for (const table of tables) {
      console.log(`\n📋 ${table}:`);
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(0);

      if (error) {
        console.log(`   ❌ Error: ${error.message}`);
      } else {
        console.log(`   ✅ يمكن الوصول للجدول`);
      }
    }
  } else {
    console.log('Policies الحالية:');
    console.table(policies);
  }
}

checkPolicies().catch(console.error);
