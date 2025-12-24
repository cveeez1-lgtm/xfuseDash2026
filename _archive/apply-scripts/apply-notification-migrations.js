const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Required:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applyMigration(filename) {
  const filepath = path.join(__dirname, 'supabase', 'migrations', filename);
  
  if (!fs.existsSync(filepath)) {
    console.error(`❌ File not found: ${filename}`);
    return false;
  }

  const sql = fs.readFileSync(filepath, 'utf8');
  
  console.log(`\n📋 Applying migration: ${filename}`);
  console.log('─'.repeat(60));
  
  const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
  
  if (error) {
    console.error(`❌ Error: ${error.message}`);
    return false;
  }
  
  console.log(`✅ Successfully applied: ${filename}`);
  return true;
}

async function main() {
  console.log('🔔 Notification System Migration Tool');
  console.log('='.repeat(60));
  
  const migrations = [
    '026_enhance_notifications_system.sql',
    '027_fix_notification_rls_security.sql',
  ];

  let success = 0;
  let failed = 0;

  for (const migration of migrations) {
    const result = await applyMigration(migration);
    if (result) {
      success++;
    } else {
      failed++;
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 Migration Summary:');
  console.log(`   ✅ Successful: ${success}`);
  console.log(`   ❌ Failed: ${failed}`);
  console.log('='.repeat(60));

  if (failed > 0) {
    console.log('\n⚠️  Some migrations failed. Please apply them manually in Supabase SQL Editor.');
    console.log('   Files located in: supabase/migrations/');
  } else {
    console.log('\n🎉 All migrations applied successfully!');
    console.log('\n📚 Next steps:');
    console.log('   1. Restart your dev server: npm run dev');
    console.log('   2. Test the new notification system');
    console.log('   3. Check /notifications page');
    console.log('   4. Configure preferences in /settings');
  }
}

main().catch(console.error);
