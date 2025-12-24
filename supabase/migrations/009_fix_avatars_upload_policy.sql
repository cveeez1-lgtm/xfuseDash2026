-- Fix avatars bucket RLS policies to allow admins to upload user avatars
-- Problem: The current policy requires auth.uid() to match the folder name,
-- which prevents admins from uploading avatars for other users

-- Drop existing restrictive policies
-- Note: We use DO block to handle errors gracefully if policies don't exist
DO $$
BEGIN
  -- Drop old policies if they exist
  DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
  DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
  DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;

  -- Drop new policies if they exist (in case of re-running this migration)
  DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
  DROP POLICY IF EXISTS "Authenticated users can update avatars" ON storage.objects;
  DROP POLICY IF EXISTS "Authenticated users can delete avatars" ON storage.objects;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Some policies could not be dropped due to insufficient privileges';
END $$;

-- Create more flexible policies that allow authenticated users to upload to the avatars bucket
CREATE POLICY "Authenticated users can upload avatars"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can update avatars"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can delete avatars"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'avatars');

-- Keep the public read policy as is
-- "Anyone can view avatars" policy already exists and is correct
