-- Update storage buckets to support larger file sizes (100MB)
-- This migration updates existing buckets to handle PDF, Word, Excel, and images up to 100MB

-- Update avatars bucket (keep at 5MB as avatars don't need to be large)
UPDATE storage.buckets
SET
  file_size_limit = 5242880, -- 5MB
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/jpg', 'image/webp']::text[]
WHERE id = 'avatars';

-- Update client-documents bucket to 100MB and add more file types
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-word',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]::text[]
WHERE id = 'client-documents';

-- Update creative-assets bucket to 100MB
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml',
    'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm',
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed'
  ]::text[]
WHERE id = 'creative-assets';

-- Update chat-attachments bucket to 100MB
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain'
  ]::text[]
WHERE id = 'chat-attachments';

-- Add comment for documentation
COMMENT ON TABLE storage.buckets IS 'Storage buckets for XFuse Marketing Management System - Updated with 100MB limit';
