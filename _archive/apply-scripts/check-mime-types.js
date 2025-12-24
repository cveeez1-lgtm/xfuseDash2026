const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkMimeTypes() {
  console.log('🔍 Checking allowed MIME types for each bucket...\n');

  try {
    const { data: buckets, error } = await supabase.storage.listBuckets();

    if (error) {
      console.error('❌ Error:', error.message);
      return;
    }

    const targetBuckets = ['avatars', 'client-documents', 'creative-assets', 'chat-attachments'];

    for (const bucket of buckets) {
      if (!targetBuckets.includes(bucket.id)) continue;

      console.log(`\n📦 ${bucket.id}`);
      console.log(`   Public: ${bucket.public}`);
      console.log(`   Size Limit: ${bucket.file_size_limit ? (bucket.file_size_limit / 1024 / 1024).toFixed(0) + ' MB' : 'Not set'}`);
      console.log(`   Allowed MIME types (${bucket.allowed_mime_types?.length || 0}):`);

      if (bucket.allowed_mime_types && bucket.allowed_mime_types.length > 0) {
        bucket.allowed_mime_types.forEach((type, index) => {
          console.log(`     ${index + 1}. ${type}`);
        });
      } else {
        console.log('     (All types allowed)');
      }
    }

    // Check if migration 010 was applied
    console.log('\n\n🔍 Checking if migration 010 was applied...\n');

    const clientDocsexpectedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];

    const clientDocsBucket = buckets.find(b => b.id === 'client-documents');

    if (clientDocsBucket) {
      let hasPowerPoint = clientDocsBucket.allowed_mime_types?.includes('application/vnd.ms-powerpoint');
      let is100MB = clientDocsBucket.file_size_limit === 104857600;

      console.log(`   PowerPoint support: ${hasPowerPoint ? '✅' : '❌'}`);
      console.log(`   100MB limit: ${is100MB ? '✅' : '❌'}`);

      if (!hasPowerPoint || !is100MB) {
        console.log('\n❌ Migration 010 was NOT applied!');
        console.log('   You need to run the MANUAL_SETUP.sql script.');
        console.log('\n📝 Steps:');
        console.log('   1. Open https://app.supabase.com');
        console.log('   2. Go to SQL Editor');
        console.log('   3. Run supabase/MANUAL_SETUP.sql');
      } else {
        console.log('\n✅ Migration 010 appears to be applied!');
      }
    }

  } catch (error) {
    console.error('\n❌ Error:', error.message);
  }
}

checkMimeTypes();
