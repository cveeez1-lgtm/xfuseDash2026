-- Migration: Add generated_images field to creative_ideas table
-- Created: 2025-01-13
-- Purpose: Store AI-generated images metadata for each creative idea

-- ========================================
-- ADD GENERATED_IMAGES COLUMN
-- ========================================

ALTER TABLE creative_ideas
ADD COLUMN generated_images JSONB DEFAULT '[]'::jsonb;

-- ========================================
-- ADD INDEX FOR PERFORMANCE
-- ========================================

CREATE INDEX idx_creative_ideas_generated_images ON creative_ideas USING gin(generated_images);

-- ========================================
-- COMMENT
-- ========================================

COMMENT ON COLUMN creative_ideas.generated_images IS 'صور مولدة بالذكاء الاصطناعي - يحتوي على معلومات الصور المولدة (URL، البرومبت، مزود البرومبت، النموذج المستخدم، التاريخ)';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ generated_images field added successfully to creative_ideas table!';
  RAISE NOTICE '📊 Structure: JSONB array containing {url, prompt, provider, model, generated_at}';
END $$;
