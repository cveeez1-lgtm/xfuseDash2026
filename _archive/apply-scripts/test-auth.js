const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testAuth() {
  console.log('🔍 اختبار المصادقة والـ RLS...\n');
  
  // Check auth.uid()
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    console.log('❌ لا يوجد مستخدم مسجل دخول!');
    console.log('   يجب تسجيل الدخول أولاً في التطبيق\n');
    return;
  }
  
  console.log('✅ المستخدم مسجل دخول:');
  console.log('   - Auth UID:', user.id);
  console.log('   - Email:', user.email);
  
  // Check users table
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('id, uid, name')
    .eq('uid', user.id)
    .single();
  
  if (userError) {
    console.log('\n❌ خطأ في جدول users:', userError.message);
  } else if (userData) {
    console.log('\n✅ بيانات المستخدم من جدول users:');
    console.log('   - User ID:', userData.id);
    console.log('   - UID:', userData.uid);
    console.log('   - Name:', userData.name);
  }
  
  // Test creating conversation
  console.log('\n🧪 اختبار إنشاء محادثة...');
  
  const { data: conv, error: convError } = await supabase
    .from('conversations')
    .insert({
      title: 'Test from Script',
      type: 'direct',
      created_by: userData?.id
    })
    .select()
    .single();
  
  if (convError) {
    console.log('❌ فشل إنشاء المحادثة:', convError.message);
    console.log('   الكود:', convError.code);
    console.log('   التفاصيل:', JSON.stringify(convError, null, 2));
  } else {
    console.log('✅ نجح إنشاء المحادثة!');
    console.log('   ID:', conv.id);
    console.log('   Created by:', conv.created_by);
    
    // Clean up
    await supabase.from('conversations').delete().eq('id', conv.id);
    console.log('   (تم الحذف للتنظيف)');
  }
}

testAuth().catch(console.error);
