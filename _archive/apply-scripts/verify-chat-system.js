#!/usr/bin/env node

/**
 * CHAT SYSTEM VERIFICATION SCRIPT
 * 
 * This script verifies that the chat system is properly configured:
 * - Database tables exist
 * - RLS policies are in place
 * - Security definer functions exist
 * - Storage bucket exists
 * - Storage policies are configured
 */

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing environment variables');
  console.error('   Please set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkTables() {
  console.log('\n📊 Checking Database Tables...');
  
  const tables = ['conversations', 'conversation_participants', 'messages'];
  let allExist = true;
  
  for (const table of tables) {
    try {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true });
      
      if (error) {
        console.error(`   ❌ Table '${table}': Not found or error`);
        console.error(`      Error: ${error.message}`);
        allExist = false;
      } else {
        console.log(`   ✅ Table '${table}': Found (${count || 0} records)`);
      }
    } catch (err) {
      console.error(`   ❌ Table '${table}': Error checking`);
      allExist = false;
    }
  }
  
  return allExist;
}

async function checkRLS() {
  console.log('\n🔒 Checking RLS Policies...');
  
  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: `
        SELECT 
          schemaname,
          tablename,
          policyname,
          CASE cmd
            WHEN 'r' THEN 'SELECT'
            WHEN 'a' THEN 'INSERT'
            WHEN 'w' THEN 'UPDATE'
            WHEN 'd' THEN 'DELETE'
            ELSE cmd::text
          END as operation
        FROM pg_policies
        WHERE tablename IN ('conversations', 'conversation_participants', 'messages')
        ORDER BY tablename, policyname;
      `
    });
    
    if (error) {
      // Try alternative method
      const { data: altData, error: altError } = await supabase
        .from('pg_policies')
        .select('tablename, policyname')
        .in('tablename', ['conversations', 'conversation_participants', 'messages']);
      
      if (altError) {
        console.log('   ⚠️  Cannot verify RLS policies automatically');
        console.log('   Please check manually in Supabase Dashboard');
        return false;
      } else {
        console.log(`   ✅ Found ${altData?.length || 0} RLS policies`);
        return true;
      }
    }
    
    if (data && data.length > 0) {
      console.log(`   ✅ Found ${data.length} RLS policies`);
      data.forEach(policy => {
        console.log(`      - ${policy.tablename}: ${policy.policyname} (${policy.operation})`);
      });
      return true;
    } else {
      console.log('   ⚠️  No RLS policies found');
      return false;
    }
  } catch (err) {
    console.log('   ⚠️  Cannot verify RLS policies');
    console.log('   Please check manually in Supabase Dashboard → Authentication → Policies');
    return false;
  }
}

async function checkFunctions() {
  console.log('\n⚙️  Checking Security Definer Functions...');
  
  const functions = [
    'is_conversation_participant',
    'get_user_conversation_ids',
    'can_create_conversation'
  ];
  
  let allExist = true;
  
  for (const func of functions) {
    try {
      // Try to call the function with dummy data to see if it exists
      const { error } = await supabase.rpc(func, {
        _user_id: '00000000-0000-0000-0000-000000000000',
        _conversation_id: '00000000-0000-0000-0000-000000000000'
      });
      
      // If error is "function not found", then it doesn't exist
      if (error && error.message.includes('does not exist')) {
        console.log(`   ❌ Function '${func}': Not found`);
        allExist = false;
      } else {
        console.log(`   ✅ Function '${func}': Found`);
      }
    } catch (err) {
      console.log(`   ⚠️  Function '${func}': Cannot verify`);
    }
  }
  
  if (!allExist) {
    console.log('\n   ⚠️  Some functions are missing!');
    console.log('   Please apply migration: supabase/migrations/008_security_definer_functions.sql');
  }
  
  return allExist;
}

async function checkStorageBucket() {
  console.log('\n💾 Checking Storage Bucket...');
  
  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();
    
    if (error) {
      console.error('   ❌ Error listing buckets:', error.message);
      return false;
    }
    
    const chatBucket = buckets.find(b => b.name === 'chat-attachments');
    
    if (chatBucket) {
      console.log('   ✅ Bucket "chat-attachments": Found');
      console.log(`      - Public: ${chatBucket.public ? 'Yes' : 'No (Recommended)'}`);
      console.log(`      - Created: ${new Date(chatBucket.created_at).toLocaleDateString()}`);
      return true;
    } else {
      console.log('   ❌ Bucket "chat-attachments": Not found');
      console.log('   Create it by running: node create-storage-bucket.js');
      return false;
    }
  } catch (err) {
    console.error('   ❌ Error checking bucket:', err.message);
    return false;
  }
}

async function checkStoragePolicies() {
  console.log('\n🔐 Checking Storage Policies...');
  
  console.log('   ℹ️  Storage policies should be checked manually in:');
  console.log('   Supabase Dashboard → Storage → chat-attachments → Policies');
  console.log('   \n   Expected policies:');
  console.log('   - Authenticated users can upload chat attachments');
  console.log('   - Authenticated users can view chat attachments');
  console.log('   - Users can delete their own chat attachments');
  
  return true;
}

async function testBasicOperation() {
  console.log('\n🧪 Testing Basic Operations...');
  
  try {
    // Try to fetch conversations (should work even if empty)
    const { data, error } = await supabase
      .from('conversations')
      .select('id, title, type')
      .limit(5);
    
    if (error) {
      console.error('   ❌ Cannot query conversations table');
      console.error(`      Error: ${error.message}`);
      return false;
    }
    
    console.log('   ✅ Successfully queried conversations table');
    console.log(`      Found ${data?.length || 0} conversation(s)`);
    return true;
  } catch (err) {
    console.error('   ❌ Error testing basic operations:', err.message);
    return false;
  }
}

async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('   💬 CHAT SYSTEM VERIFICATION SCRIPT');
  console.log('═══════════════════════════════════════════');
  
  const results = {
    tables: await checkTables(),
    rls: await checkRLS(),
    functions: await checkFunctions(),
    bucket: await checkStorageBucket(),
    policies: await checkStoragePolicies(),
    operations: await testBasicOperation()
  };
  
  console.log('\n═══════════════════════════════════════════');
  console.log('   📋 VERIFICATION SUMMARY');
  console.log('═══════════════════════════════════════════');
  
  console.log(`   Database Tables:     ${results.tables ? '✅ Pass' : '❌ Fail'}`);
  console.log(`   RLS Policies:        ${results.rls ? '✅ Pass' : '⚠️  Check manually'}`);
  console.log(`   Security Functions:  ${results.functions ? '✅ Pass' : '❌ Fail'}`);
  console.log(`   Storage Bucket:      ${results.bucket ? '✅ Pass' : '❌ Fail'}`);
  console.log(`   Storage Policies:    ${results.policies ? 'ℹ️  Check manually' : '⚠️  Check manually'}`);
  console.log(`   Basic Operations:    ${results.operations ? '✅ Pass' : '❌ Fail'}`);
  
  const criticalChecks = [results.tables, results.functions, results.bucket, results.operations];
  const allPassed = criticalChecks.every(r => r === true);
  
  console.log('\n═══════════════════════════════════════════');
  if (allPassed) {
    console.log('   ✅ CHAT SYSTEM IS READY!');
    console.log('   You can now use the chat feature at /chat');
  } else {
    console.log('   ⚠️  SOME ISSUES FOUND');
    console.log('   Please fix the issues above before using chat');
    console.log('\n   Quick fixes:');
    if (!results.tables || !results.functions) {
      console.log('   - Apply migrations in Supabase SQL Editor:');
      console.log('     1. supabase/migrations/007_chat_system_fixed.sql');
      console.log('     2. supabase/migrations/008_security_definer_functions.sql');
    }
    if (!results.bucket) {
      console.log('   - Create storage bucket: node create-storage-bucket.js');
    }
  }
  console.log('═══════════════════════════════════════════\n');
  
  process.exit(allPassed ? 0 : 1);
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err.message);
  process.exit(1);
});
