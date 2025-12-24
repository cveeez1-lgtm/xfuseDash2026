-- Migration: Migrate existing creative ideas from JSONB to table
-- Created: 2025-01-13
-- Purpose: Move data from clients.content_calendar (JSONB) to creative_ideas table

-- ========================================
-- MIGRATE EXISTING DATA
-- ========================================

DO $$
DECLARE
  client_record RECORD;
  idea_record JSONB;
  idea_item JSONB;
BEGIN
  -- Loop through all clients that have content_calendar data
  FOR client_record IN
    SELECT id, content_calendar
    FROM clients
    WHERE content_calendar IS NOT NULL
    AND jsonb_array_length(content_calendar) > 0
  LOOP
    -- Loop through each idea in the content_calendar array
    FOR idea_item IN
      SELECT * FROM jsonb_array_elements(client_record.content_calendar)
    LOOP
      -- Insert into creative_ideas table
      INSERT INTO creative_ideas (
        id,
        client_id,
        date,
        title,
        platform,
        content_type,
        post_goal,
        content_pillar,
        language,
        campaign,
        target_audience,
        caption,
        cta,
        hashtags,
        design_notes,
        reference_url,
        has_logo,
        has_brand_guide,
        has_raw_images,
        has_product_library,
        aspect_ratio,
        video_duration,
        export_settings,
        has_subtitles,
        writer_id,
        designer_id,
        approval_status,
        publish_method,
        scheduling_tool,
        post_url,
        has_boost,
        utm_parameters,
        reach,
        impressions,
        likes,
        comments,
        shares,
        saves,
        ctr,
        cpc,
        cpl,
        roas,
        performance_notes,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (
        COALESCE((idea_item->>'id')::UUID, uuid_generate_v4()),
        client_record.id,
        COALESCE((idea_item->>'date')::DATE, CURRENT_DATE),
        COALESCE(idea_item->>'title', idea_item->>'idea', 'Untitled'),
        COALESCE(NULLIF(idea_item->>'platform', ''), 'instagram'),
        COALESCE(NULLIF(idea_item->>'contentType', ''), 'image'),
        COALESCE(NULLIF(idea_item->>'postGoal', ''), 'awareness'),
        COALESCE(NULLIF(idea_item->>'contentPillar', ''), 'product'),
        COALESCE(NULLIF(idea_item->>'language', ''), 'ar'),
        idea_item->>'campaign',
        idea_item->>'targetAudience',
        idea_item->>'caption',
        idea_item->>'cta',
        idea_item->>'hashtags',
        idea_item->>'designNotes',
        idea_item->>'referenceUrl',
        COALESCE((idea_item->>'hasLogo')::BOOLEAN, false),
        COALESCE((idea_item->>'hasBrandGuide')::BOOLEAN, false),
        COALESCE((idea_item->>'hasRawImages')::BOOLEAN, false),
        COALESCE((idea_item->>'hasProductLibrary')::BOOLEAN, false),
        idea_item->>'aspectRatio',
        idea_item->>'videoDuration',
        idea_item->>'exportSettings',
        COALESCE((idea_item->>'hasSubtitles')::BOOLEAN, false),
        CASE
          WHEN idea_item->>'writerId' IS NOT NULL AND idea_item->>'writerId' != ''
          THEN (idea_item->>'writerId')::UUID
          ELSE NULL
        END,
        CASE
          WHEN idea_item->>'designerId' IS NOT NULL AND idea_item->>'designerId' != ''
          THEN (idea_item->>'designerId')::UUID
          ELSE NULL
        END,
        COALESCE(idea_item->>'approvalStatus', 'draft'),
        idea_item->>'publishMethod',
        idea_item->>'schedulingTool',
        idea_item->>'postUrl',
        COALESCE((idea_item->>'hasBoost')::BOOLEAN, false),
        idea_item->>'utmParameters',
        idea_item->>'reach',
        idea_item->>'impressions',
        idea_item->>'likes',
        idea_item->>'comments',
        idea_item->>'shares',
        idea_item->>'saves',
        idea_item->>'ctr',
        idea_item->>'cpc',
        idea_item->>'cpl',
        idea_item->>'roas',
        idea_item->>'performanceNotes',
        COALESCE((idea_item->>'createdAt')::TIMESTAMPTZ, NOW()),
        COALESCE(
          (SELECT id FROM users WHERE id = (idea_item->>'createdBy')::UUID LIMIT 1),
          (SELECT id FROM users WHERE role = 'admin' AND active = true LIMIT 1),
          (SELECT id FROM users WHERE active = true LIMIT 1)
        ),
        COALESCE((idea_item->>'updatedAt')::TIMESTAMPTZ, NOW()),
        COALESCE(
          (SELECT id FROM users WHERE id = (idea_item->>'updatedBy')::UUID LIMIT 1),
          (SELECT id FROM users WHERE role = 'admin' AND active = true LIMIT 1),
          (SELECT id FROM users WHERE active = true LIMIT 1)
        )
      )
      ON CONFLICT (id) DO NOTHING;  -- Skip if already exists

    END LOOP;
  END LOOP;

  RAISE NOTICE '✅ Data migration completed successfully!';
  RAISE NOTICE 'Total ideas migrated: %', (SELECT COUNT(*) FROM creative_ideas);
END $$;

-- ========================================
-- OPTIONAL: Clear old JSONB data
-- ========================================
-- Uncomment the following lines if you want to clear the old content_calendar data
-- WARNING: Only do this after verifying the migration was successful!

-- UPDATE clients SET content_calendar = '[]'::jsonb WHERE content_calendar IS NOT NULL;
-- COMMENT ON COLUMN clients.content_calendar IS 'DEPRECATED - Data migrated to creative_ideas table';
