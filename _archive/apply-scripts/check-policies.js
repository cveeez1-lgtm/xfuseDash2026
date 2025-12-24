const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkPolicies() {
  console.log('🔐 Checking Storage Policies with admin access...\n');

  try {
    // Query policies directly using service role
    const { data, error } = await supabase
      .from('pg_policies')
      .select('schemaname, tablename, policyname, permissive, roles, cmd')
      .eq('schemaname', 'storage')
      .eq('tablename', 'objects')
      .order('policyname');

    if (error) {
      console.log('❌ Error querying policies:', error.message);
      console.log('\nTrying alternative method...\n');

      // Try using rpc
      const { data: rpcData, error: rpcError } = await supabase.rpc('exec_sql', {
        sql: `
          SELECT schemaname, tablename, policyname, cmd, roles
          FROM pg_policies
          WHERE schemaname = 'storage' AND tablename = 'objects'
          ORDER BY policyname;
        `
      });

      if (rpcError) {
        console.log('❌ RPC also failed:', rpcError.message);
        console.log('\n⚠️  Cannot check policies directly. This is normal.');
        console.log('   Policies should be working if buckets exist.\n');
        return;
      }

      console.log('✅ Found policies via RPC:', rpcData);
      return;
    }

    if (!data || data.length === 0) {
      console.log('⚠️  No policies found in pg_policies table');
      console.log('   This might mean:');
      console.log('   1. Policies are not created yet');
      console.log('   2. We dont have permission to view them\n');
      return;
    }

    console.log(`✅ Found ${data.length} storage policies:\n`);

    // Group by bucket
    const buckets = ['avatars', 'client-documents', 'creative-assets', 'chat-attachments'];

    buckets.forEach(bucket => {
      const bucketPolicies = data.filter(p => p.policyname.toLowerCase().includes(bucket) ||
                                              p.policyname.includes('authenticated') ||
                                              p.policyname.includes('Allow'));

      if (bucketPolicies.length > 0) {
        console.log(`\n📦 ${bucket}:`);
        bucketPolicies.forEach(p => {
          console.log(`   ${p.cmd} - ${p.policyname}`);
        });
      }
    });

    // Check for required policies
    console.log('\n\n🔍 Checking required policies for client-documents...\n');

    const requiredPolicies = [
      'Authenticated users can upload client documents',
      'Authenticated users can view client documents',
      'Authenticated users can update client documents',
      'Authenticated users can delete client documents'
    ];

    requiredPolicies.forEach(policyName => {
      const exists = data.some(p => p.policyname === policyName);
      console.log(`${exists ? '✅' : '❌'} ${policyName}`);
    });

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
  }
}

checkPolicies();
