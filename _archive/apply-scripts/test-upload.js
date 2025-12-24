const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function testUpload() {
  console.log('🧪 Testing file upload to client-documents bucket...\n');

  try {
    const testFileName = `test-upload-${Date.now()}.txt`;
    const testContent = 'This is a test file to verify upload functionality';
    const testPath = `market-research/test-client/${testFileName}`;

    console.log(`📤 Uploading test file: ${testPath}`);
    console.log(`   Content size: ${testContent.length} bytes\n`);

    // Test upload with service role
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('client-documents')
      .upload(testPath, testContent, {
        contentType: 'text/plain',
        upsert: false
      });

    if (uploadError) {
      console.log('❌ Upload failed!');
      console.log('   Error:', uploadError.message);
      console.log('   Code:', uploadError.statusCode || uploadError.status);
      console.log('   Details:', JSON.stringify(uploadError, null, 2));

      if (uploadError.message.includes('Bucket not found')) {
        console.log('\n⚠️  The bucket exists in the list but cannot be accessed.');
        console.log('   This might mean the bucket was not created properly.');
      } else if (uploadError.message.includes('policy')) {
        console.log('\n⚠️  RLS policy is blocking the upload.');
        console.log('   You need to run MANUAL_SETUP.sql to create policies.');
      }

      return;
    }

    console.log('✅ Upload successful!');
    console.log('   Path:', uploadData.path);
    console.log('   ID:', uploadData.id);

    // Get public URL
    const { data: urlData } = supabase
      .storage
      .from('client-documents')
      .getPublicUrl(testPath);

    console.log('   Public URL:', urlData.publicUrl);

    // Try to list files
    console.log('\n📁 Listing files in market-research/test-client/...');
    const { data: listData, error: listError } = await supabase
      .storage
      .from('client-documents')
      .list('market-research/test-client', {
        limit: 10,
        sortBy: { column: 'created_at', order: 'desc' }
      });

    if (listError) {
      console.log('⚠️  Cannot list files:', listError.message);
    } else {
      console.log(`✅ Found ${listData.length} file(s)`);
      listData.forEach(file => {
        console.log(`   - ${file.name} (${(file.metadata.size / 1024).toFixed(2)} KB)`);
      });
    }

    // Clean up
    console.log('\n🧹 Cleaning up test file...');
    const { error: deleteError } = await supabase
      .storage
      .from('client-documents')
      .remove([testPath]);

    if (deleteError) {
      console.log('⚠️  Could not delete test file:', deleteError.message);
    } else {
      console.log('✅ Test file deleted successfully');
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL TESTS PASSED!');
    console.log('='.repeat(60));
    console.log('\nStorage is working correctly with service role.');
    console.log('The issue might be with:');
    console.log('1. User authentication in the app');
    console.log('2. RLS policies for regular users (not service role)');
    console.log('3. The way data is being sent from the frontend\n');

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message);
    console.error('Stack:', error.stack);
  }
}

testUpload();
