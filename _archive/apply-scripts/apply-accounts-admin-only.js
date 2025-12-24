const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function executeSQLDirect(sql) {
  try {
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
      throw new Error(error);
    }

    return await response.json();
  } catch (error) {
    throw error;
  }
}

async function applyMigration() {
  try {
    console.log('🚀 تحديث صلاحيات جدول الحسابات...\n');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '028_fix_accounts_admin_only.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 تم تحميل ملف التحديث');
    console.log('⏳ تطبيق التحديث على Supabase...\n');

    // Execute the migration
    await executeSQLDirect(migrationSQL);

    console.log('\n🎉 تم التحديث بنجاح!\n');
    console.log('📋 الصلاحيات الجديدة:');
    console.log('   ✅ الكل يقدر يشوف الحسابات');
    console.log('   ✅ المدير فقط يقدر يضيف حسابات');
    console.log('   ✅ المدير فقط يقدر يعدل الحسابات');
    console.log('   ✅ المدير فقط يقدر يحذف الحسابات');
    console.log('   ✅ المدير فقط يقدر يرفع/يحذف صور الحسابات');
    console.log('\n✨ النظام جاهز!');

  } catch (error) {
    console.error('❌ فشل التحديث:', error.message);

    console.log('\n📝 الطريقة البديلة:');
    console.log('   1. افتح Supabase Dashboard > SQL Editor');
    console.log('   2. انسخ محتوى: supabase/migrations/028_fix_accounts_admin_only.sql');
    console.log('   3. الصق وشغّل في SQL Editor');

    process.exit(1);
  }
}

applyMigration();
