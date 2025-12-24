const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!');
  console.error('Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyMigration() {
  console.log('🚀 Starting accounts migration...\n');

  try {
    // Read migration files
    const migration1Path = path.join(__dirname, 'supabase/migrations/026_accounts_table.sql');
    const migration2Path = path.join(__dirname, 'supabase/migrations/028_update_accounts_table.sql');

    // Check if accounts table exists
    console.log('1️⃣ Checking if accounts table exists...');
    const { data: tables, error: tablesError } = await supabase
      .from('accounts')
      .select('id')
      .limit(1);

    if (tablesError) {
      if (tablesError.message.includes('does not exist') || tablesError.message.includes('undefined')) {
        console.log('⚠️  Accounts table does not exist. Creating...\n');

        // Apply first migration to create table
        const sql1 = fs.readFileSync(migration1Path, 'utf8');
        console.log('📄 Applying migration: 026_accounts_table.sql');

        const { error: createError } = await supabase.rpc('exec_sql', {
          sql_query: sql1
        });

        if (createError) {
          // Try alternative method using REST API
          console.log('⚠️  exec_sql failed, trying direct SQL execution...');
          const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': supabaseServiceKey,
              'Authorization': `Bearer ${supabaseServiceKey}`
            },
            body: JSON.stringify({ sql_query: sql1 })
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Failed to create table:', errorText);
            console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
            console.log('━'.repeat(60));
            console.log(sql1);
            console.log('━'.repeat(60));
          } else {
            console.log('✅ Table created successfully!');
          }
        } else {
          console.log('✅ Table created successfully!');
        }
      } else {
        throw tablesError;
      }
    } else {
      console.log('✅ Accounts table already exists\n');
    }

    // Apply second migration to update table
    console.log('2️⃣ Updating accounts table with new columns...');
    const sql2 = fs.readFileSync(migration2Path, 'utf8');
    console.log('📄 Applying migration: 028_update_accounts_table.sql\n');

    const { error: updateError } = await supabase.rpc('exec_sql', {
      sql_query: sql2
    });

    if (updateError) {
      // Try alternative method
      console.log('⚠️  exec_sql failed, trying direct SQL execution...');
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': supabaseServiceKey,
          'Authorization': `Bearer ${supabaseServiceKey}`
        },
        body: JSON.stringify({ sql_query: sql2 })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Failed to update table:', errorText);
        console.log('\n📋 Please run this SQL manually in Supabase SQL Editor:');
        console.log('━'.repeat(60));
        console.log(sql2);
        console.log('━'.repeat(60));
      } else {
        console.log('✅ Table updated successfully!');
      }
    } else {
      console.log('✅ Table updated successfully!');
    }

    console.log('\n🎉 Migration completed!');
    console.log('\n📊 You can now use the accounts page.');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    console.log('\n📋 Manual SQL to run in Supabase SQL Editor:');
    console.log('━'.repeat(60));

    try {
      const sql1 = fs.readFileSync(path.join(__dirname, 'supabase/migrations/026_accounts_table.sql'), 'utf8');
      const sql2 = fs.readFileSync(path.join(__dirname, 'supabase/migrations/028_update_accounts_table.sql'), 'utf8');
      console.log(sql1);
      console.log('\n-- Then run:\n');
      console.log(sql2);
    } catch (readError) {
      console.error('Could not read migration files:', readError);
    }

    console.log('━'.repeat(60));
    process.exit(1);
  }
}

applyMigration();
