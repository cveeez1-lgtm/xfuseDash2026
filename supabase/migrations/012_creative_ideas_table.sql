-- Migration: Create creative_ideas table
-- Created: 2025-01-13
-- Purpose: Move creative ideas from JSONB field to dedicated table for better performance and querying

-- ========================================
-- CREATE CREATIVE IDEAS TABLE
-- ========================================

CREATE TABLE creative_ideas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Client reference
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- 1. التخطيط والمعلومات الأساسية
  date DATE NOT NULL,
  title TEXT NOT NULL,
  platform TEXT NOT NULL,
  content_type TEXT NOT NULL,
  post_goal TEXT NOT NULL,
  content_pillar TEXT NOT NULL,
  language TEXT NOT NULL,
  campaign TEXT,
  target_audience TEXT,

  -- 2. تفاصيل الكرييتيف والنسخ
  caption TEXT,
  cta TEXT,
  hashtags TEXT,
  design_notes TEXT,
  reference_url TEXT,
  has_logo BOOLEAN DEFAULT false,
  has_brand_guide BOOLEAN DEFAULT false,
  has_raw_images BOOLEAN DEFAULT false,
  has_product_library BOOLEAN DEFAULT false,

  -- 3. المواصفات الفنية
  aspect_ratio TEXT,
  video_duration TEXT,
  export_settings TEXT,
  has_subtitles BOOLEAN DEFAULT false,

  -- 4. سير العمل والتسليمات
  writer_id UUID REFERENCES users(id),
  designer_id UUID REFERENCES users(id),
  approval_status TEXT DEFAULT 'draft' CHECK (approval_status IN ('draft', 'pending', 'approved', 'rejected')),

  -- 5. النشر والترويج
  publish_method TEXT,
  scheduling_tool TEXT,
  post_url TEXT,
  has_boost BOOLEAN DEFAULT false,
  utm_parameters TEXT,

  -- 6. قياس الأداء
  reach TEXT,
  impressions TEXT,
  likes TEXT,
  comments TEXT,
  shares TEXT,
  saves TEXT,
  ctr TEXT,
  cpc TEXT,
  cpl TEXT,
  roas TEXT,
  performance_notes TEXT,

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES users(id),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID NOT NULL REFERENCES users(id)
);

-- ========================================
-- CREATE INDEXES
-- ========================================

CREATE INDEX idx_creative_ideas_client_id ON creative_ideas(client_id);
CREATE INDEX idx_creative_ideas_date ON creative_ideas(date);
CREATE INDEX idx_creative_ideas_platform ON creative_ideas(platform);
CREATE INDEX idx_creative_ideas_approval_status ON creative_ideas(approval_status);
CREATE INDEX idx_creative_ideas_writer_id ON creative_ideas(writer_id);
CREATE INDEX idx_creative_ideas_designer_id ON creative_ideas(designer_id);
CREATE INDEX idx_creative_ideas_created_at ON creative_ideas(created_at DESC);

-- ========================================
-- CREATE TRIGGERS
-- ========================================

CREATE TRIGGER update_creative_ideas_updated_at BEFORE UPDATE ON creative_ideas
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- COMMENTS
-- ========================================

COMMENT ON TABLE creative_ideas IS 'جدول الأفكار الإبداعية - يحتوي على جميع معلومات الأفكار الإبداعية للعملاء';
COMMENT ON COLUMN creative_ideas.client_id IS 'معرف العميل - Foreign Key إلى جدول clients';
COMMENT ON COLUMN creative_ideas.approval_status IS 'حالة الموافقة - draft, pending, approved, rejected';
COMMENT ON COLUMN creative_ideas.platform IS 'المنصة - facebook, instagram, twitter, linkedin, tiktok, snapchat, youtube';
COMMENT ON COLUMN creative_ideas.content_type IS 'نوع المحتوى - image, carousel, video, reel, story, article';

-- ========================================
-- SUCCESS MESSAGE
-- ========================================

DO $$
BEGIN
  RAISE NOTICE '✅ Creative Ideas table created successfully!';
  RAISE NOTICE '📊 Ready to migrate data from clients.content_calendar JSONB field';
END $$;
