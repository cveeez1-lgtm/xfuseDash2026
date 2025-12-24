const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

async function createBucket() {
  console.log('📦 إنشاء Storage Bucket للمرفقات...\n');
  
  // Check if bucket exists
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  
  if (listError) {
    console.log('❌ خطأ في الحصول على قائمة Buckets:', listError.message);
    return;
  }
  
  console.log('📋 Buckets الموجودة:');
  buckets.forEach(bucket => {
    console.log('   -', bucket.name, bucket.public ? '(عام)' : '(خاص)');
  });
  
  const bucketExists = buckets.find(b => b.name === 'chat-attachments');
  
  if (bucketExists) {
    console.log('\n✅ Bucket "chat-attachments" موجود بالفعل!\n');
    return;
  }
  
  console.log('\n🆕 إنشاء bucket جديد: chat-attachments...');
  
  const { data, error } = await supabase.storage.createBucket('chat-attachments', {
    public: false,
    fileSizeLimit: 52428800, // 50 MB
    allowedMimeTypes: [
      'image/*',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'application/zip'
    ]
  });
  
  if (error) {
    console.log('❌ خطأ في إنشاء Bucket:', error.message);
    return;
  }
  
  console.log('✅ تم إنشاء Bucket بنجاح!');
  console.log('   - الاسم: chat-attachments');
  console.log('   - النوع: خاص (private)');
  console.log('   - الحد الأقصى للحجم: 50 MB');
  console.log('\n🔐 إضافة RLS Policies للـ bucket...\n');
  
  // Note: Storage policies need to be set via SQL
  console.log('⚠️  ملاحظة: يجب إضافة RLS policies عبر SQL Editor:');
  console.log('\nالصق هذا الكود في Supabase SQL Editor:\n');
  console.log('-- Allow authenticated users to upload files');
  console.log('CREATE POLICY "Users can upload chat attachments"');
  console.log('ON storage.objects FOR INSERT');
  console.log('TO authenticated');
  console.log('WITH CHECK (bucket_id = \'chat-attachments\');');
  console.log('\n-- Allow users to view files in their conversations');
  console.log('CREATE POLICY "Users can view chat attachments"');
  console.log('ON storage.objects FOR SELECT');
  console.log('TO authenticated');
  console.log('USING (bucket_id = \'chat-attachments\');');
  console.log('\n-- Allow users to delete their own files');
  console.log('CREATE POLICY "Users can delete their chat attachments"');
  console.log('ON storage.objects FOR DELETE');
  console.log('TO authenticated');
  console.log('USING (bucket_id = \'chat-attachments\' AND auth.uid()::text = owner);');
}

createBucket().catch(console.error);
