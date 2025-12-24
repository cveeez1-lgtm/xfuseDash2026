-- Fix MIME types for storage buckets
-- Add more comprehensive MIME type support including common variations
-- Migration 011 - 2025-11-12

-- Update client-documents bucket with comprehensive MIME types
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    -- PDF
    'application/pdf',
    -- Microsoft Word
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-word',
    'application/vnd.ms-word.document.macroEnabled.12',
    -- Microsoft Excel
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel.sheet.macroEnabled.12',
    'application/vnd.ms-excel.sheet.binary.macroEnabled.12',
    -- Microsoft PowerPoint
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint.presentation.macroEnabled.12',
    -- Text files (for notes, CSV, etc)
    'text/plain',
    'text/csv',
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'client-documents';

-- Update creative-assets bucket
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/svg+xml',
    'image/bmp',
    'image/tiff',
    -- Videos
    'video/mp4',
    'video/quicktime',
    'video/x-msvideo',
    'video/webm',
    'video/mpeg',
    'video/x-ms-wmv',
    -- PDF
    'application/pdf',
    -- Archives
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/x-7z-compressed',
    -- Adobe files
    'application/postscript', -- AI files
    'image/vnd.adobe.photoshop', -- PSD files
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'creative-assets';

-- Update chat-attachments bucket
UPDATE storage.buckets
SET
  file_size_limit = 104857600, -- 100MB
  allowed_mime_types = ARRAY[
    -- Images
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
    'image/bmp',
    -- PDF
    'application/pdf',
    -- Microsoft Office
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    -- Text files
    'text/plain',
    'text/csv',
    -- Generic fallback
    'application/octet-stream'
  ]::text[]
WHERE id = 'chat-attachments';

-- Keep avatars strict (images only)
UPDATE storage.buckets
SET
  file_size_limit = 5242880, -- 5MB
  allowed_mime_types = ARRAY[
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif'
  ]::text[]
WHERE id = 'avatars';

-- Add comment
COMMENT ON TABLE storage.buckets IS 'Storage buckets for XFuse - Updated with comprehensive MIME type support (Migration 011)';
