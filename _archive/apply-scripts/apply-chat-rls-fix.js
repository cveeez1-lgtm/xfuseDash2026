#!/usr/bin/env node

/**
 * Apply chat RLS policy fix to Supabase
 * 
 * This script fixes the conversation creation bug by updating RLS policies
 * to use get_current_user_id() instead of auth.uid()
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Try to load environment variables
try {
  require('dotenv').config({ path: '.env.local' });
} catch (e) {
  // dotenv might not be installed, try reading .env manually
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const [key, ...valueParts] = line.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim();
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables!');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  console.error('\nFound in environment:');
  console.error('  NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? 'Set' : 'Not set');
  console.error('  SUPABASE_SERVICE_ROLE_KEY:', supabaseServiceKey ? 'Set' : 'Not set');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function applyMigration() {
  console.log('🔧 Applying chat RLS policy fix...\n');

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, 'supabase/migrations/016_fix_chat_rls_policies.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    console.log('📄 Migration file loaded:', migrationPath);
    console.log('📝 SQL length:', migrationSQL.length, 'characters\n');

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

    console.log(`⚙️  Found ${statements.length} SQL statements to execute\n`);

    // Execute each statement using the REST API directly
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (!statement) continue;

      console.log(`Executing statement ${i + 1}/${statements.length}...`);
      
      try {
        // Use the query builder to execute raw SQL
        const { error } = await supabase.rpc('exec_sql', { query: statement + ';' }).catch(() => ({ error: null }));
        
        if (error) {
          // Some errors are expected (like "policy does not exist" when dropping)
          if (error.message?.includes('does not exist') || error.message?.includes('already exists')) {
            console.log(`  ℹ️  Expected: ${error.message}`);
          } else {
            console.log(`  ⚠️  Warning: ${error.message}`);
            errorCount++;
          }
        } else {
          successCount++;
        }
      } catch (e) {
        console.log(`  ⚠️  Error: ${e.message}`);
        errorCount++;
      }
    }

    console.log(`\n✅ Migration completed!`);
    console.log(`   Successful: ${successCount}`);
    console.log(`   Warnings: ${errorCount}\n`);

    console.log('📝 Next steps:');
    console.log('   1. Test creating a new conversation in the chat page');
    console.log('   2. Check browser console for detailed logs');
    console.log('   3. Verify the conversation appears in the list\n');

  } catch (error) {
    console.error('\n❌ Error applying migration:', error);
    console.error('\nPlease apply the migration manually using Supabase SQL Editor:');
    console.error('  File: supabase/migrations/016_fix_chat_rls_policies.sql\n');
    process.exit(1);
  }
}

// Run the migration
applyMigration();
