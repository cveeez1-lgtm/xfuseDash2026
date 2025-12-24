-- Fix Accounts Table - Admin Only Access
-- المدير فقط يستطيع إدارة الحسابات

-- Drop existing policies
DROP POLICY IF EXISTS "Allow authenticated users to view accounts" ON accounts;
DROP POLICY IF EXISTS "Allow authenticated users to insert accounts" ON accounts;
DROP POLICY IF EXISTS "Allow authenticated users to update accounts" ON accounts;
DROP POLICY IF EXISTS "Allow authenticated users to delete accounts" ON accounts;

-- Create new policies - Admin only

-- All users can view accounts
CREATE POLICY "Everyone can view accounts"
  ON accounts FOR SELECT
  TO authenticated
  USING (true);

-- Only admins can insert accounts
CREATE POLICY "Only admins can insert accounts"
  ON accounts FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()
      AND role = 'admin'
    )
  );

-- Only admins can update accounts
CREATE POLICY "Only admins can update accounts"
  ON accounts FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()
      AND role = 'admin'
    )
  );

-- Only admins can delete accounts
CREATE POLICY "Only admins can delete accounts"
  ON accounts FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()
      AND role = 'admin'
    )
  );

-- Storage policies - Admin only for uploads and deletes
DROP POLICY IF EXISTS "Allow authenticated users to upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to view site images" ON storage.objects;
DROP POLICY IF EXISTS "Allow admins to delete site images" ON storage.objects;

-- Everyone can view images
CREATE POLICY "Everyone can view account site images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'account_site_images');

-- Only admins can upload images
CREATE POLICY "Only admins can upload account site images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'account_site_images' AND
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()
      AND role = 'admin'
    )
  );

-- Only admins can delete images
CREATE POLICY "Only admins can delete account site images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'account_site_images' AND
    EXISTS (
      SELECT 1 FROM users
      WHERE uid = auth.uid()
      AND role = 'admin'
    )
  );
