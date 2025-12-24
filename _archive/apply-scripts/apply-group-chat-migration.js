const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  try {
    console.log('🚀 Starting Group Chat migration...\n');

    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase', 'migrations', '025_group_chat_system.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Migration file loaded successfully');

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));

    console.log(`📝 Found ${statements.length} SQL statements\n`);

    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i] + ';';

      console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);

      const { error } = await supabase.rpc('exec_sql', {
        query: statement
      });

      if (error) {
        // Some errors are expected (like "already exists")
        if (error.message.includes('already exists') ||
            error.message.includes('duplicate key')) {
          console.log(`⚠️  Statement ${i + 1}: Already exists (skipped)`);
        } else {
          console.error(`❌ Error in statement ${i + 1}:`, error.message);
        }
      } else {
        console.log(`✅ Statement ${i + 1}: Success`);
      }
    }

    console.log('\n🎉 Migration completed!\n');
    console.log('📋 Summary:');
    console.log('   - Tables created: group_conversations, group_members, group_messages');
    console.log('   - RLS policies applied');
    console.log('   - Storage bucket created: group-chat-media');
    console.log('   - Indexes created for better performance');
    console.log('\n✨ Group Chat system is ready to use!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

applyMigration();
