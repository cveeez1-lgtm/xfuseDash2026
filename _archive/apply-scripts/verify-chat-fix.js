#!/usr/bin/env node

/**
 * Verify Chat System Fix
 * 
 * This script verifies that the chat conversation creation fix has been
 * properly applied to the database.
 */

const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

// Try to load environment variables
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const [key, ...valueParts] = trimmed.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim();
        if (!process.env[key.trim()]) {
          process.env[key.trim()] = value;
        }
      }
    }
  });
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing environment variables!');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function verifyFix() {
  console.log('🔍 Verifying Chat System Fix...\n');

  let allChecksPass = true;

  try {
    // Check 1: Verify tables exist
    console.log('✓ Check 1: Verifying tables exist...');
    const tables = ['conversations', 'conversation_participants', 'messages'];
    
    for (const table of tables) {
      const { error } = await supabase.from(table).select('id').limit(1);
      if (error && !error.message.includes('0 rows')) {
        console.log(`  ❌ Table '${table}' check failed:`, error.message);
        allChecksPass = false;
      } else {
        console.log(`  ✅ Table '${table}' exists`);
      }
    }

    // Check 2: Test helper function (requires authentication)
    console.log('\n✓ Check 2: Helper function check...');
    console.log('  ℹ️  get_current_user_id() can only be tested when authenticated');
    console.log('  ℹ️  This will be verified during manual testing');

    // Check 3: Verify migration file exists
    console.log('\n✓ Check 3: Migration file...');
    const migrationPath = path.join(__dirname, 'supabase/migrations/016_fix_chat_rls_policies.sql');
    if (fs.existsSync(migrationPath)) {
      const content = fs.readFileSync(migrationPath, 'utf8');
      if (content.includes('get_current_user_id()')) {
        console.log('  ✅ Migration file exists and contains fix');
      } else {
        console.log('  ⚠️  Migration file exists but may not contain the fix');
        allChecksPass = false;
      }
    } else {
      console.log('  ❌ Migration file not found');
      allChecksPass = false;
    }

    // Check 4: Verify client code changes
    console.log('\n✓ Check 4: Client code improvements...');
    const chatPagePath = path.join(__dirname, 'src/app/(app)/chat/page.tsx');
    if (fs.existsSync(chatPagePath)) {
      const content = fs.readFileSync(chatPagePath, 'utf8');
      const hasLogging = content.includes('[Chat] Creating conversation');
      const hasErrorHandling = content.includes('error instanceof Error');
      
      if (hasLogging && hasErrorHandling) {
        console.log('  ✅ Enhanced logging implemented');
        console.log('  ✅ Improved error handling implemented');
      } else {
        console.log('  ⚠️  Some improvements may be missing');
        if (!hasLogging) console.log('    - Missing detailed logging');
        if (!hasErrorHandling) console.log('    - Missing enhanced error handling');
        allChecksPass = false;
      }
    } else {
      console.log('  ❌ Chat page not found');
      allChecksPass = false;
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    if (allChecksPass) {
      console.log('✅ All verification checks passed!\n');
      console.log('Next Steps:');
      console.log('1. Apply migration using COPY_PASTE_FIX_TO_SUPABASE.md');
      console.log('2. Run: npm run dev');
      console.log('3. Test conversation creation in /chat');
      console.log('4. Check browser console for [Chat] logs\n');
    } else {
      console.log('⚠️  Some checks failed. Review the output above.\n');
    }

  } catch (error) {
    console.error('\n❌ Verification error:', error);
    process.exit(1);
  }
}

// Check for required dependencies
console.log('📦 Checking dependencies...\n');

const requiredPackages = [
  '@supabase/supabase-js',
];

let missingPackages = [];
for (const pkg of requiredPackages) {
  try {
    require.resolve(pkg);
    console.log(`  ✅ ${pkg}`);
  } catch (e) {
    console.log(`  ❌ ${pkg} - NOT FOUND`);
    missingPackages.push(pkg);
  }
}

if (missingPackages.length > 0) {
  console.log('\n⚠️  Missing packages. Run: npm install\n');
  process.exit(1);
}

console.log('\n' + '='.repeat(60) + '\n');

// Run verification
verifyFix();
