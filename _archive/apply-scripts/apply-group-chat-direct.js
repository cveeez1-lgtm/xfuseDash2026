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
    console.log('🚀 Starting Group Chat migration...\n');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '025_group_chat_system.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Migration file loaded successfully');
    console.log('⏳ Applying migration to Supabase...\n');

    // Execute the entire migration as one transaction
    await executeSQLDirect(migrationSQL);

    console.log('\n🎉 Migration completed successfully!\n');
    console.log('📋 Summary:');
    console.log('   ✅ Tables created: group_conversations, group_members, group_messages');
    console.log('   ✅ RLS policies applied');
    console.log('   ✅ Storage bucket created: group-chat-media');
    console.log('   ✅ Indexes created for better performance');
    console.log('\n✨ Group Chat system is ready to use!');

  } catch (error) {
    console.error('❌ Migration failed:', error.message);

    // Try alternative method - copy paste to Supabase SQL Editor
    console.log('\n📝 Alternative method:');
    console.log('   1. Go to Supabase Dashboard > SQL Editor');
    console.log('   2. Copy the contents of: supabase/migrations/025_group_chat_system.sql');
    console.log('   3. Paste and run in SQL Editor');

    process.exit(1);
  }
}

applyMigration();
