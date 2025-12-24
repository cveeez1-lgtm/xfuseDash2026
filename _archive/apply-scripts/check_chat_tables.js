const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkTables() {
  console.log('🔍 فحص جداول نظام المحادثات...\n');
  
  // Check conversations table
  const { data: conversations, error: convError } = await supabase
    .from('conversations')
    .select('id')
    .limit(1);
  
  console.log('1. جدول conversations:', convError ? '❌ غير موجود - ' + convError.message : '✅ موجود');
  
  // Check conversation_participants table
  const { data: participants, error: partError } = await supabase
    .from('conversation_participants')
    .select('id')
    .limit(1);
  
  console.log('2. جدول conversation_participants:', partError ? '❌ غير موجود - ' + partError.message : '✅ موجود');
  
  // Check messages table
  const { data: messages, error: msgError } = await supabase
    .from('messages')
    .select('id')
    .limit(1);
  
  console.log('3. جدول messages:', msgError ? '❌ غير موجود - ' + msgError.message : '✅ موجود');
  
  // Check RLS policies
  console.log('\n🔒 فحص RLS Policies...');
  
  // Try to query as anonymous user (should fail if RLS is working)
  const anonSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  
  const { data: anonTest, error: anonError } = await anonSupabase
    .from('conversations')
    .select('id')
    .limit(1);
  
  if (anonError && anonError.message.includes('Row Level Security')) {
    console.log('✅ RLS مفعل بشكل صحيح');
  } else if (anonError) {
    console.log('⚠️  RLS قد يكون مفعل ولكن هناك خطأ:', anonError.message);
  } else {
    console.log('⚠️  RLS قد لا يكون مفعل بشكل صحيح (يمكن القراءة بدون مصادقة)');
  }
  
  // Count existing data
  console.log('\n📊 عدد السجلات الموجودة:');
  if (!convError) {
    const { count } = await supabase.from('conversations').select('*', { count: 'exact', head: true });
    console.log('   - محادثات:', count || 0);
  }
  if (!partError) {
    const { count } = await supabase.from('conversation_participants').select('*', { count: 'exact', head: true });
    console.log('   - مشاركين:', count || 0);
  }
  if (!msgError) {
    const { count } = await supabase.from('messages').select('*', { count: 'exact', head: true });
    console.log('   - رسائل:', count || 0);
  }
}

checkTables().catch(console.error);
