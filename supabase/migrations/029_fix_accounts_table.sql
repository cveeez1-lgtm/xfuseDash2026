-- Fix accounts table structure
-- First, check and add all missing columns

-- Drop the table if it exists and recreate it with correct structure
DROP TABLE IF EXISTS accounts CASCADE;

-- Create accounts table with all fields
CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_image_url TEXT,
  site_name TEXT NOT NULL,
  site_link TEXT NOT NULL,
  site_email TEXT NOT NULL,
  site_password TEXT NOT NULL,
  subscription_type TEXT NOT NULL CHECK (subscription_type IN ('Paid', 'Free')),
  department TEXT NOT NULL,
  subscription_price NUMERIC,
  subscription_duration TEXT,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow authenticated users to view accounts" ON accounts
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to insert accounts" ON accounts
FOR INSERT TO authenticated
WITH CHECK (true);

CREATE POLICY "Allow authenticated users to update accounts" ON accounts
FOR UPDATE TO authenticated
USING (true);

CREATE POLICY "Allow authenticated users to delete accounts" ON accounts
FOR DELETE TO authenticated
USING (true);

-- Add update trigger
CREATE OR REPLACE FUNCTION update_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_accounts_updated_at_trigger ON accounts;

CREATE TRIGGER update_accounts_updated_at_trigger
BEFORE UPDATE ON accounts
FOR EACH ROW
EXECUTE FUNCTION update_accounts_updated_at();

-- Add indexes for better performance
CREATE INDEX idx_accounts_department ON accounts(department);
CREATE INDEX idx_accounts_subscription_type ON accounts(subscription_type);
CREATE INDEX idx_accounts_created_at ON accounts(created_at DESC);

-- Storage bucket for site images (create if not exists)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('account_site_images', 'account_site_images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Storage policies for account_site_images bucket
DROP POLICY IF EXISTS "Allow authenticated users to upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to view site images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete site images" ON storage.objects;

CREATE POLICY "Allow authenticated users to upload site images" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'account_site_images');

CREATE POLICY "Allow authenticated users to view site images" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'account_site_images');

CREATE POLICY "Allow authenticated users to delete site images" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'account_site_images');
