-- ============================================
-- STORAGE POLICIES FOR CHAT ATTACHMENTS
-- ============================================
-- Apply these policies to secure the chat-attachments bucket

-- Enable RLS on storage.objects (if not already enabled)
-- Note: This is typically already enabled by default in Supabase

-- ============================================
-- UPLOAD POLICY
-- ============================================

CREATE POLICY IF NOT EXISTS "Authenticated users can upload chat attachments"
ON storage.objects 
FOR INSERT 
TO authenticated
WITH CHECK (
  bucket_id = 'chat-attachments'
);

-- ============================================
-- VIEW/DOWNLOAD POLICY
-- ============================================

CREATE POLICY IF NOT EXISTS "Authenticated users can view chat attachments"
ON storage.objects 
FOR SELECT 
TO authenticated
USING (
  bucket_id = 'chat-attachments'
);

-- ============================================
-- UPDATE POLICY
-- ============================================

CREATE POLICY IF NOT EXISTS "Users can update their own chat attachments"
ON storage.objects 
FOR UPDATE 
TO authenticated
USING (
  bucket_id = 'chat-attachments' 
  AND owner = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'chat-attachments'
);

-- ============================================
-- DELETE POLICY
-- ============================================

CREATE POLICY IF NOT EXISTS "Users can delete their own chat attachments"
ON storage.objects 
FOR DELETE 
TO authenticated
USING (
  bucket_id = 'chat-attachments' 
  AND owner = auth.uid()::text
);

-- ============================================
-- COMMENTS
-- ============================================

COMMENT ON POLICY "Authenticated users can upload chat attachments" ON storage.objects IS 
'Allows any authenticated user to upload files to the chat-attachments bucket';

COMMENT ON POLICY "Authenticated users can view chat attachments" ON storage.objects IS 
'Allows any authenticated user to view and download files from chat-attachments bucket';

COMMENT ON POLICY "Users can delete their own chat attachments" ON storage.objects IS 
'Allows users to delete only the files they uploaded';

-- ============================================
-- VERIFICATION QUERY
-- ============================================

-- Run this to verify policies are created:
-- SELECT * FROM pg_policies WHERE tablename = 'objects' AND policyname LIKE '%chat%';
