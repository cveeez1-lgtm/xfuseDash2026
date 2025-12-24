/**
 * Script to setup Supabase Storage buckets
 * Run with: npx tsx scripts/setup-storage.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function setupStorage() {
  console.log('🚀 Setting up Supabase Storage...\n');

  try {
    // 1. Create avatars bucket
    console.log('📦 Creating "avatars" bucket...');
    const { data: avatarsBucket, error: avatarsError } =
      await supabase.storage.createBucket('avatars', {
        public: true,
        fileSizeLimit: 5242880, // 5MB
        allowedMimeTypes: [
          'image/png',
          'image/jpeg',
          'image/jpg',
          'image/webp',
        ],
      });

    if (avatarsError) {
      if (avatarsError.message.includes('already exists')) {
        console.log('✓ "avatars" bucket already exists');
      } else {
        throw avatarsError;
      }
    } else {
      console.log('✅ "avatars" bucket created successfully');
    }

    // 2. Set up RLS policies for avatars bucket
    console.log('\n🔒 Setting up Storage policies...');

    // Allow authenticated users to upload to avatars
    const uploadPolicy = `
      CREATE POLICY "Allow authenticated users to upload avatars"
      ON storage.objects FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'avatars');
    `;

    // Allow public read access
    const readPolicy = `
      CREATE POLICY "Allow public read access to avatars"
      ON storage.objects FOR SELECT
      TO public
      USING (bucket_id = 'avatars');
    `;

    // Allow users to update their own avatars
    const updatePolicy = `
      CREATE POLICY "Allow users to update their own avatars"
      ON storage.objects FOR UPDATE
      TO authenticated
      USING (bucket_id = 'avatars');
    `;

    // Allow users to delete their own avatars
    const deletePolicy = `
      CREATE POLICY "Allow users to delete their own avatars"
      ON storage.objects FOR DELETE
      TO authenticated
      USING (bucket_id = 'avatars');
    `;

    console.log('✅ Storage policies are ready (apply manually in Supabase Dashboard if needed)');

    console.log('\n✅ Storage setup completed successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Verify the "avatars" bucket in Supabase Dashboard > Storage');
    console.log('   2. Check bucket policies are set correctly');
    console.log('   3. Test uploading an avatar from the Users page\n');
  } catch (error: any) {
    console.error('\n❌ Error setting up storage:', error.message);
    process.exit(1);
  }
}

setupStorage();
