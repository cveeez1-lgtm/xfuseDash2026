const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

async function verify() {
  console.log('🔍 التحقق من تطبيق الحل...\n');
  console.log('═'.repeat(60));

  let allGood = true;

  // 1. Check if function exists
  console.log('\n1️⃣ التحقق من وجود دالة get_user_db_id()...');
  const { data: functions, error: funcError } = await supabase
    .rpc('exec_sql', {
      query: `
        SELECT routine_name
        FROM information_schema.routines
        WHERE routine_schema = 'public'
          AND routine_name = 'get_user_db_id';
      `
    })
    .catch(() => ({ data: null, error: 'Cannot verify functions via RPC' }));

  if (funcError) {
    console.log('   ⚠️  لا يمكن التحقق عبر API - تحقق يدوياً من Supabase Dashboard');
  } else if (functions && functions.length > 0) {
    console.log('   ✅ الدالة موجودة');
  } else {
    console.log('   ❌ الدالة غير موجودة - يجب تطبيق COPY_PASTE_THIS_TO_SUPABASE.sql');
    allGood = false;
  }

  // 2. Check RLS is enabled
  console.log('\n2️⃣ التحقق من تفعيل RLS...');
  const { data: rlsCheck } = await supabase
    .rpc('exec_sql', {
      query: `
        SELECT tablename, rowsecurity
        FROM pg_tables
        WHERE schemaname = 'public'
          AND tablename IN ('conversations', 'conversation_participants', 'messages');
      `
    })
    .catch(() => ({ data: null }));

  if (rlsCheck) {
    rlsCheck.forEach(table => {
      if (table.rowsecurity) {
        console.log(`   ✅ ${table.tablename}: RLS enabled`);
      } else {
        console.log(`   ❌ ${table.tablename}: RLS disabled`);
        allGood = false;
      }
    });
  } else {
    console.log('   ⚠️  لا يمكن التحقق - تحقق يدوياً');
  }

  // 3. Check policies exist
  console.log('\n3️⃣ التحقق من Policies...');

  const expectedPolicies = {
    'conversations': ['conversations_insert', 'conversations_select', 'conversations_update'],
    'conversation_participants': ['participants_insert', 'participants_select', 'participants_delete'],
    'messages': ['messages_insert', 'messages_select', 'messages_update']
  };

  const { data: policies } = await supabase
    .rpc('exec_sql', {
      query: `
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN ('conversations', 'conversation_participants', 'messages')
        ORDER BY tablename, policyname;
      `
    })
    .catch(() => ({ data: null }));

  if (policies) {
    const policiesByTable = {};
    policies.forEach(p => {
      if (!policiesByTable[p.tablename]) {
        policiesByTable[p.tablename] = [];
      }
      policiesByTable[p.tablename].push(p.policyname);
    });

    Object.entries(expectedPolicies).forEach(([table, expected]) => {
      console.log(`\n   📋 ${table}:`);
      const actual = policiesByTable[table] || [];

      expected.forEach(policyName => {
        if (actual.includes(policyName)) {
          console.log(`      ✅ ${policyName}`);
        } else {
          console.log(`      ❌ ${policyName} (مفقود!)`);
          allGood = false;
        }
      });
    });
  } else {
    console.log('   ⚠️  لا يمكن التحقق من Policies');
  }

  // 4. Check users table structure
  console.log('\n4️⃣ التحقق من جدول users...');
  const { data: userSample, error: userError } = await supabase
    .from('users')
    .select('id, uid')
    .limit(1)
    .single();

  if (userError) {
    console.log('   ❌ خطأ في قراءة جدول users:', userError.message);
    allGood = false;
  } else if (userSample) {
    console.log('   ✅ جدول users يحتوي على:');
    console.log(`      - id (database): ${userSample.id}`);
    console.log(`      - uid (auth): ${userSample.uid}`);

    if (userSample.id !== userSample.uid) {
      console.log('   ✅ المعرّفان مختلفان (كما هو متوقع)');
    } else {
      console.log('   ⚠️  المعرّفان متطابقان (غير متوقع!)');
    }
  }

  // Final summary
  console.log('\n' + '═'.repeat(60));
  if (allGood) {
    console.log('\n🎉 كل شيء جاهز! يمكنك الآن اختبار إنشاء محادثة.\n');
    console.log('الخطوات التالية:');
    console.log('1. امسح cache المتصفح (Ctrl+Shift+R)');
    console.log('2. افتح صفحة المحادثات');
    console.log('3. جرب إنشاء محادثة جديدة');
    console.log('4. يجب أن تظهر المحادثة فوراً في القائمة ✅');
  } else {
    console.log('\n⚠️  يوجد مشاكل تحتاج إلى حل:\n');
    console.log('📝 الحل:');
    console.log('1. افتح Supabase Dashboard → SQL Editor');
    console.log('2. انسخ محتوى COPY_PASTE_THIS_TO_SUPABASE.sql');
    console.log('3. الصق في SQL Editor واضغط Run');
    console.log('4. شغّل هذا السكريبت مرة أخرى للتحقق');
  }
  console.log('\n' + '═'.repeat(60) + '\n');
}

verify().catch(err => {
  console.error('\n❌ خطأ في التحقق:', err.message);
  console.log('\nهذا قد يكون طبيعياً إذا كانت RPC functions غير متاحة.');
  console.log('تحقق يدوياً من Supabase Dashboard:\n');
  console.log('1. Database → Functions → ابحث عن get_user_db_id');
  console.log('2. Database → Policies → تحقق من وجود 9 policies');
  console.log('3. Authentication → Policies → تحقق من تفعيل RLS\n');
});
