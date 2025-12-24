const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function runTests() {
  console.log('🧪 اختبار شامل لنظام المحادثات\n');
  console.log('='.repeat(60) + '\n');
  
  // Test 1: Check tables exist
  console.log('📋 اختبار 1: فحص الجداول...');
  const tables = ['conversations', 'conversation_participants', 'messages'];
  let tablesOK = true;
  
  for (const table of tables) {
    const { data, error } = await supabase.from(table).select('id').limit(1);
    if (error) {
      console.log('   ❌', table, '- خطأ:', error.message);
      tablesOK = false;
    } else {
      console.log('   ✅', table, '- موجود');
    }
  }
  
  // Test 2: Check storage bucket
  console.log('\n📦 اختبار 2: فحص Storage Bucket...');
  const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
  const chatBucket = buckets?.find(b => b.name === 'chat-attachments');
  
  if (chatBucket) {
    console.log('   ✅ chat-attachments موجود');
    console.log('      - نوع:', chatBucket.public ? 'عام (public)' : 'خاص (private)');
  } else {
    console.log('   ❌ chat-attachments غير موجود');
  }
  
  // Test 3: Count data
  console.log('\n📊 اختبار 3: عدد السجلات...');
  for (const table of tables) {
    const { count } = await supabase
      .from(table)
      .select('*', { count: 'exact', head: true });
    console.log('   -', table + ':', count || 0);
  }
  
  // Test 4: Check if app can connect
  console.log('\n🔗 اختبار 4: اختبار الاتصال...');
  const { data: testUser, error: userError } = await supabase
    .from('users')
    .select('id, name')
    .limit(1)
    .single();
  
  if (testUser) {
    console.log('   ✅ الاتصال بقاعدة البيانات ناجح');
    console.log('      - مستخدم تجريبي:', testUser.name);
  } else {
    console.log('   ⚠️  لا يوجد مستخدمين في قاعدة البيانات');
  }
  
  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('\n📝 الملخص:\n');
  
  if (tablesOK && chatBucket) {
    console.log('✅ جميع المكونات الأساسية جاهزة!');
    console.log('✅ يمكنك الآن استخدام نظام المحادثات\n');
    console.log('📌 الخطوة التالية:');
    console.log('   1. طبّق Security Definer Functions من الملف:');
    console.log('      supabase/migrations/008_security_definer_functions.sql');
    console.log('   2. في Supabase Dashboard SQL Editor');
    console.log('   3. شغّل التطبيق: npm run dev');
    console.log('   4. جرّب إنشاء محادثة\n');
  } else {
    console.log('⚠️  بعض المكونات ناقصة');
    console.log('📖 راجع الدليل: CHAT_COMPLETE_FIX_GUIDE.md\n');
  }
}

runTests().catch(console.error);
