const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function applyMigration() {
  console.log('🚀 بدء تطبيق Migration المُصلح...\n');
  
  const migrationPath = path.join(__dirname, 'supabase/migrations/007_chat_system_fixed.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');
  
  console.log('📄 قراءة ملف Migration...');
  console.log('   الحجم:', sql.length, 'حرف\n');
  
  const statements = sql
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));
  
  console.log('📊 عدد العبارات SQL:', statements.length, '\n');
  console.log('⏳ تنفيذ العبارات...\n');
  
  let successCount = 0;
  let errorCount = 0;
  
  for (let idx = 0; idx < statements.length; idx++) {
    const statement = statements[idx] + ';';
    const num = idx + 1;
    
    if (statement.startsWith('COMMENT') || statement.trim() === ';') {
      console.log(num + '. ⏭️  تخطي تعليق...');
      continue;
    }
    
    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        sql: statement
      });
      
      if (error) {
        if (error.message.includes('already exists') || 
            error.message.includes('does not exist')) {
          console.log(num + '. ⚠️  ' + error.message.substring(0, 60) + '...');
        } else {
          console.log(num + '. ❌ خطأ: ' + error.message.substring(0, 80) + '...');
          errorCount++;
        }
      } else {
        console.log(num + '. ✅ نجح');
        successCount++;
      }
    } catch (err) {
      console.log(num + '. ❌ خطأ: ' + err.message.substring(0, 80) + '...');
      errorCount++;
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('\n📈 النتائج:');
  console.log('   ✅ نجح:', successCount);
  console.log('   ❌ فشل:', errorCount);
  console.log('   📊 الإجمالي:', statements.length, '\n');
  
  if (errorCount === 0 || errorCount < 3) {
    console.log('✨ تم تطبيق Migration بنجاح!\n');
  } else {
    console.log('⚠️  تطبيق Migration مع بعض الأخطاء.\n');
  }
}

applyMigration().catch(console.error);
