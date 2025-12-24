-- Migration: Add generated_prompts field to creative_ideas table
-- Created: 2025-01-14
-- Purpose: Store AI-generated prompts history for each creative idea

-- ========================================
-- ADD GENERATED_PROMPTS COLUMN
-- ========================================

ALTER TABLE creative_ideas
ADD COLUMN generated_prompts JSONB DEFAULT '[]'::jsonb;

-- ========================================
-- ADD INDEX FOR PERFORMANCE
-- ========================================

CREATE INDEX idx_creative_ideas_generated_prompts ON creative_ideas USING gin(generated_prompts);

-- ========================================
-- COMMENT
-- ========================================

COMMENT ON COLUMN creative_ideas.generated_prompts IS 'برومبتات مولدة بالذكاء الاصطناعي - يحتوي على سجل البرومبتات المولدة (النص، المزود، التاريخ)';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ generated_prompts field added successfully to creative_ideas table!';
  RAISE NOTICE '📊 Structure: JSONB array containing {prompt, provider, generated_at}';
END $$;
