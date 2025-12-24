-- Migration: Add uploaded_files column to creative_ideas table
-- Purpose: Store uploaded images and videos for creative ideas
-- Date: 2025-01-21

-- Add uploaded_files column to store file metadata (url, path, type, name, size, uploaded_at)
ALTER TABLE creative_ideas
ADD COLUMN IF NOT EXISTS uploaded_files JSONB DEFAULT NULL;

-- Add comment to explain the column
COMMENT ON COLUMN creative_ideas.uploaded_files IS 'Array of uploaded files (images/videos) with metadata: [{url, path, type, name, size, uploaded_at}]';

-- Create index for better query performance on uploaded_files
CREATE INDEX IF NOT EXISTS idx_creative_ideas_uploaded_files
ON creative_ideas USING GIN (uploaded_files);
