const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStorage() {
  console.log('🔍 Checking Supabase Storage...\n');
  console.log('URL:', supabaseUrl);
  console.log('');

  try {
    // Check buckets
    console.log('📦 Checking Storage Buckets...');
    const { data: buckets, error: bucketsError } = await supabase
      .storage
      .listBuckets();

    if (bucketsError) {
      console.error('❌ Error fetching buckets:', bucketsError);
      return;
    }

    console.log(`Found ${buckets.length} buckets:\n`);

    const requiredBuckets = ['avatars', 'client-documents', 'creative-assets', 'chat-attachments'];

    buckets.forEach(bucket => {
      const isRequired = requiredBuckets.includes(bucket.id);
      const icon = isRequired ? '✅' : '📁';
      console.log(`${icon} ${bucket.id}`);
      console.log(`   Public: ${bucket.public ? 'Yes' : 'No'}`);
      console.log(`   File Size Limit: ${bucket.file_size_limit ? (bucket.file_size_limit / 1024 / 1024).toFixed(0) + ' MB' : 'Not set'}`);
      console.log(`   Allowed MIME types: ${bucket.allowed_mime_types?.length || 0} types`);
      console.log('');
    });

    // Check for missing buckets
    console.log('\n🔍 Checking for missing buckets...');
    const existingBucketIds = buckets.map(b => b.id);
    const missingBuckets = requiredBuckets.filter(id => !existingBucketIds.includes(id));

    if (missingBuckets.length > 0) {
      console.log(`❌ Missing ${missingBuckets.length} required buckets:`);
      missingBuckets.forEach(id => console.log(`   - ${id}`));
      console.log('\n⚠️  You need to run the MANUAL_SETUP.sql script!');
    } else {
      console.log('✅ All required buckets exist!');
    }

    // Check policies using raw SQL
    console.log('\n\n🔐 Checking Storage Policies...');
    const { data: policies, error: policiesError } = await supabase
      .rpc('execute_sql', {
        query: `SELECT policyname, cmd FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage' ORDER BY policyname;`
      })
      .catch(() => {
        // If RPC doesn't exist, try direct query
        return supabase.from('pg_policies').select('policyname, cmd').eq('tablename', 'objects').eq('schemaname', 'storage');
      });

    if (!policiesError && policies) {
      console.log(`Found ${policies.length || 0} policies`);
    } else {
      console.log('⚠️  Could not check policies (this is normal if you don\'t have admin access)');
    }

    // Try to upload a test file
    console.log('\n\n🧪 Testing file upload to client-documents bucket...');
    if (existingBucketIds.includes('client-documents')) {
      const testFileName = `test-${Date.now()}.txt`;
      const testContent = 'Test file from check-supabase script';

      const { data: uploadData, error: uploadError } = await supabase
        .storage
        .from('client-documents')
        .upload(testFileName, testContent, {
          contentType: 'text/plain',
          upsert: false
        });

      if (uploadError) {
        console.log('❌ Upload test failed:', uploadError.message);
        if (uploadError.message.includes('Bucket not found')) {
          console.log('\n⚠️  PROBLEM: Bucket exists in list but cannot be accessed!');
          console.log('   This means the bucket was not created properly.');
          console.log('   Solution: Run the MANUAL_SETUP.sql script in Supabase SQL Editor');
        }
      } else {
        console.log('✅ Upload test successful!');
        console.log('   Path:', uploadData.path);

        // Clean up test file
        await supabase.storage.from('client-documents').remove([testFileName]);
        console.log('   (Test file cleaned up)');
      }
    } else {
      console.log('⏭️  Skipping upload test (client-documents bucket not found)');
    }

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
  }

  console.log('\n' + '='.repeat(60));
  console.log('📋 SUMMARY:');
  console.log('='.repeat(60));
  console.log('\nIf you see missing buckets or upload errors:');
  console.log('1. Open https://app.supabase.com');
  console.log('2. Go to SQL Editor');
  console.log('3. Copy and paste supabase/MANUAL_SETUP.sql');
  console.log('4. Run the script');
  console.log('5. Refresh this check\n');
}

checkStorage();
