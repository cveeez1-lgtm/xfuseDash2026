const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function fixStorageMimeTypes() {
  console.log('🔧 Fixing storage MIME types...\n');

  try {
    // Read the SQL file
    const fs = require('fs');
    const path = require('path');
    const sql = fs.readFileSync(
      path.join(__dirname, 'supabase/migrations/011_fix_mime_types.sql'),
      'utf-8'
    );

    console.log('📄 SQL migration content loaded\n');

    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

    console.log(`📝 Found ${statements.length} statements to execute\n`);

    // Execute each UPDATE statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      if (statement.toLowerCase().includes('update storage.buckets')) {
        console.log(`\n🔄 Executing statement ${i + 1}...`);
        console.log(`Statement: ${statement.substring(0, 100)}...\n`);

        // Execute raw SQL using the REST API
        const response = await fetch(
          `${supabaseUrl}/rest/v1/rpc/exec_sql`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseKey,
              'Authorization': `Bearer ${supabaseKey}`,
              'Prefer': 'return=minimal'
            },
            body: JSON.stringify({
              query: statement + ';'
            })
          }
        );

        if (!response.ok) {
          console.log(`⚠️  Statement ${i + 1} response:`, response.status, response.statusText);

          // Try alternative method - direct SQL execution
          console.log('Trying alternative method with sql endpoint...');

          const sqlResponse = await fetch(
            `${supabaseUrl}/rest/v1/`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`,
                'X-Supabase-SQL': 'true'
              },
              body: statement + ';'
            }
          );

          console.log('Alternative method response:', sqlResponse.status, sqlResponse.statusText);
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`);
        }
      }
    }

    console.log('\n\n✅ All statements processed!\n');
    console.log('⚠️  Note: If you see errors above, you may need to run the SQL manually.');
    console.log('   Go to: https://supabase.com/dashboard/project/jpnilzwszqiubxhvqtjt/sql/new\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.log('\n📋 Manual fix required:');
    console.log('1. Go to: https://supabase.com/dashboard/project/jpnilzwszqiubxhvqtjt/sql/new');
    console.log('2. Copy the contents of supabase/migrations/011_fix_mime_types.sql');
    console.log('3. Paste and run it in the SQL Editor\n');
  }
}

fixStorageMimeTypes();
