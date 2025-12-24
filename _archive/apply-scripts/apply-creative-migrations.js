const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function executeSQLFile(filePath) {
  try {
    console.log(`\n📄 Executing: ${path.basename(filePath)}`);

    const sql = fs.readFileSync(filePath, 'utf8');

    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s && !s.startsWith('--') && s !== '');

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      // Skip comments and empty statements
      if (!statement || statement.startsWith('--')) continue;

      console.log(`  Executing statement ${i + 1}/${statements.length}...`);

      const { data, error } = await supabase.rpc('exec_sql', {
        query: statement + ';'
      });

      if (error) {
        // Try direct approach if RPC fails
        const { error: directError } = await supabase
          .from('_sql_runner')
          .select('*')
          .is('dummy', null);

        if (directError || error.message.includes('exec_sql')) {
          console.log('  ⚠️  RPC not available, using alternative method...');
          // We'll need to use Supabase SQL Editor manually
          throw new Error('Please apply this migration manually in Supabase SQL Editor');
        }

        throw error;
      }
    }

    console.log(`✅ ${path.basename(filePath)} executed successfully`);
    return true;
  } catch (error) {
    console.error(`❌ Error executing ${path.basename(filePath)}:`, error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Applying creative_ideas migrations...\n');

  const migrations = [
    'supabase/migrations/012_creative_ideas_table.sql',
    'supabase/migrations/013_creative_ideas_rls.sql',
    'supabase/migrations/014_migrate_existing_data.sql'
  ];

  let success = true;
  for (const migration of migrations) {
    const result = await executeSQLFile(migration);
    if (!result) {
      success = false;
      console.log('\n⚠️  Failed to apply migrations automatically.');
      console.log('📝 Please apply the following migrations manually in Supabase SQL Editor:');
      console.log('   https://app.supabase.com/project/jpnilzwszqiubxhvqtjt/sql\n');
      for (const m of migrations) {
        console.log(`   - ${m}`);
      }
      break;
    }
  }

  if (success) {
    console.log('\n✅ All migrations applied successfully!');
    console.log('🎉 Creative ideas table is ready to use!');
  }
}

main();
