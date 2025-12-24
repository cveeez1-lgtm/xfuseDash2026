-- Migration: Ad Campaigns Management System
-- Description: Tables for managing Facebook ad accounts, campaigns, and insights
-- Created: 2025

-- ========================================
-- Table: ad_accounts
-- Description: Stores connected Facebook ad accounts
-- ========================================
CREATE TABLE IF NOT EXISTS ad_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

      -- Facebook account info
        fb_account_id TEXT NOT NULL UNIQUE, -- Facebook Ad Account ID (e.g., act_123456789)
          fb_account_name TEXT NOT NULL,
            access_token TEXT NOT NULL, -- Encrypted access token
              token_expires_at TIMESTAMPTZ,

                -- Account status
                  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disconnected', 'expired')),
                    currency TEXT DEFAULT 'USD',
                      timezone TEXT DEFAULT 'UTC',

                        -- Permissions
                          is_verified BOOLEAN DEFAULT false,
                            permissions JSONB DEFAULT '[]'::jsonb, -- Array of granted permissions

                              -- Metadata
                                last_sync_at TIMESTAMPTZ,
                                  sync_frequency TEXT DEFAULT 'hourly' CHECK (sync_frequency IN ('realtime', 'hourly', 'daily')),

                                    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                                      );

                                      -- ========================================
                                      -- Table: ad_campaigns
                                      -- Description: Stores ad campaigns from Facebook
                                      -- ========================================
                                      CREATE TABLE IF NOT EXISTS ad_campaigns (
                                        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                          ad_account_id UUID NOT NULL REFERENCES ad_accounts(id) ON DELETE CASCADE,

                                            -- Facebook campaign info
                                              fb_campaign_id TEXT NOT NULL, -- Facebook Campaign ID
                                                fb_campaign_name TEXT NOT NULL,

                                                  -- Campaign details
                                                    objective TEXT, -- e.g., 'OUTCOME_TRAFFIC', 'OUTCOME_LEADS', etc.
                                                      status TEXT NOT NULL CHECK (status IN ('ACTIVE', 'PAUSED', 'DELETED', 'ARCHIVED')),

                                                        -- Budget
                                                          daily_budget DECIMAL(12, 2),
                                                            lifetime_budget DECIMAL(12, 2),
                                                              budget_remaining DECIMAL(12, 2),

                                                                -- Schedule
                                                                  start_time TIMESTAMPTZ,
                                                                    stop_time TIMESTAMPTZ,

                                                                      -- Metadata from FB
                                                                        fb_created_time TIMESTAMPTZ,
                                                                          fb_updated_time TIMESTAMPTZ,

                                                                            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                                                              updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

                                                                                UNIQUE(ad_account_id, fb_campaign_id)
                                                                                );

                                                                                -- ========================================
                                                                                -- Table: campaign_insights
                                                                                -- Description: Stores campaign performance metrics
                                                                                -- ========================================
                                                                                CREATE TABLE IF NOT EXISTS campaign_insights (
                                                                                  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                                                                    campaign_id UUID NOT NULL REFERENCES ad_campaigns(id) ON DELETE CASCADE,

                                                                                      -- Time range
                                                                                        date_start DATE NOT NULL,
                                                                                          date_stop DATE NOT NULL,

                                                                                            -- Spend metrics
                                                                                              spend DECIMAL(12, 2) DEFAULT 0,
                                                                                                cpm DECIMAL(12, 4) DEFAULT 0, -- Cost per 1000 impressions
                                                                                                  cpc DECIMAL(12, 4) DEFAULT 0, -- Cost per click
                                                                                                    ctr DECIMAL(8, 4) DEFAULT 0, -- Click-through rate
                                                                                                      cpp DECIMAL(12, 4) DEFAULT 0, -- Cost per purchase

                                                                                                        -- Performance metrics
                                                                                                          impressions BIGINT DEFAULT 0,
                                                                                                            clicks BIGINT DEFAULT 0,
                                                                                                              reach BIGINT DEFAULT 0,
                                                                                                                frequency DECIMAL(8, 4) DEFAULT 0,

                                                                                                                  -- Conversion metrics
                                                                                                                    conversions BIGINT DEFAULT 0,
                                                                                                                      conversion_rate DECIMAL(8, 4) DEFAULT 0,
                                                                                                                        cost_per_conversion DECIMAL(12, 4) DEFAULT 0,

                                                                                                                          -- Revenue metrics (if available)
                                                                                                                            purchase_value DECIMAL(12, 2) DEFAULT 0,
                                                                                                                              roas DECIMAL(8, 4) DEFAULT 0, -- Return on ad spend

                                                                                                                                -- Engagement metrics
                                                                                                                                  post_engagements BIGINT DEFAULT 0,
                                                                                                                                    page_likes BIGINT DEFAULT 0,
                                                                                                                                      post_shares BIGINT DEFAULT 0,
                                                                                                                                        video_views BIGINT DEFAULT 0,

                                                                                                                                          -- Additional data
                                                                                                                                            inline_link_clicks BIGINT DEFAULT 0,
                                                                                                                                              outbound_clicks BIGINT DEFAULT 0,

                                                                                                                                                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                                                                                                                                  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

                                                                                                                                                    UNIQUE(campaign_id, date_start, date_stop)
                                                                                                                                                    );

                                                                                                                                                    -- ========================================
                                                                                                                                                    -- Table: ad_creative_assets
                                                                                                                                                    -- Description: Stores creative assets used in ads
                                                                                                                                                    -- ========================================
                                                                                                                                                    CREATE TABLE IF NOT EXISTS ad_creative_assets (
                                                                                                                                                      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                                                                                                                                        campaign_id UUID REFERENCES ad_campaigns(id) ON DELETE CASCADE,
                                                                                                                                                          ad_account_id UUID NOT NULL REFERENCES ad_accounts(id) ON DELETE CASCADE,

                                                                                                                                                            -- Asset info
                                                                                                                                                              asset_type TEXT NOT NULL CHECK (asset_type IN ('image', 'video', 'carousel')),
                                                                                                                                                                asset_url TEXT NOT NULL,
                                                                                                                                                                  thumbnail_url TEXT,

                                                                                                                                                                    -- Creative details
                                                                                                                                                                      headline TEXT,
                                                                                                                                                                        body_text TEXT,
                                                                                                                                                                          call_to_action TEXT,

                                                                                                                                                                            -- Performance (if tracked separately)
                                                                                                                                                                              performance_score DECIMAL(5, 2), -- 0-100 score

                                                                                                                                                                                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                                                                                                                                                                  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                                                                                                                                                                                  );

                                                                                                                                                                                  -- ========================================
                                                                                                                                                                                  -- Table: campaign_recommendations
                                                                                                                                                                                  -- Description: AI-generated recommendations for campaigns
                                                                                                                                                                                  -- ========================================
                                                                                                                                                                                  CREATE TABLE IF NOT EXISTS campaign_recommendations (
                                                                                                                                                                                    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                                                                                                                                                                      campaign_id UUID REFERENCES ad_campaigns(id) ON DELETE CASCADE,
                                                                                                                                                                                        ad_account_id UUID REFERENCES ad_accounts(id) ON DELETE CASCADE,

                                                                                                                                                                                          -- Recommendation details
                                                                                                                                                                                            type TEXT NOT NULL CHECK (type IN ('budget', 'targeting', 'creative', 'bidding', 'schedule')),
                                                                                                                                                                                              severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
                                                                                                                                                                                                title TEXT NOT NULL,
                                                                                                                                                                                                  description TEXT NOT NULL,

                                                                                                                                                                                                    -- Action items
                                                                                                                                                                                                      suggested_action TEXT,
                                                                                                                                                                                                        potential_impact TEXT, -- e.g., "+15% conversions", "Save $500/month"

                                                                                                                                                                                                          -- Status
                                                                                                                                                                                                            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'dismissed', 'scheduled')),
                                                                                                                                                                                                              applied_at TIMESTAMPTZ,
                                                                                                                                                                                                                dismissed_at TIMESTAMPTZ,

                                                                                                                                                                                                                  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                                                                                                                                                                                                                    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                                                                                                                                                                                                                    );

                                                                                                                                                                                                                    -- ========================================
                                                                                                                                                                                                                    -- Indexes for performance
                                                                                                                                                                                                                    -- ========================================
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_ad_accounts_user_id ON ad_accounts(user_id);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_ad_accounts_status ON ad_accounts(status);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_ad_campaigns_account_id ON ad_campaigns(ad_account_id);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_ad_campaigns_status ON ad_campaigns(status);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_campaign_insights_campaign_id ON campaign_insights(campaign_id);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_campaign_insights_date ON campaign_insights(date_start, date_stop);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_ad_creative_assets_campaign_id ON ad_creative_assets(campaign_id);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_campaign_recommendations_campaign_id ON campaign_recommendations(campaign_id);
                                                                                                                                                                                                                    CREATE INDEX IF NOT EXISTS idx_campaign_recommendations_status ON campaign_recommendations(status);

                                                                                                                                                                                                                    -- ========================================
                                                                                                                                                                                                                    -- Updated_at triggers
                                                                                                                                                                                                                    -- ========================================
                                                                                                                                                                                                                    CREATE OR REPLACE FUNCTION update_updated_at_column()
                                                                                                                                                                                                                    RETURNS TRIGGER AS $$
                                                                                                                                                                                                                    BEGIN
                                                                                                                                                                                                                      NEW.updated_at = NOW();
                                                                                                                                                                                                                        RETURN NEW;
                                                                                                                                                                                                                        END;
                                                                                                                                                                                                                        $$ LANGUAGE plpgsql;

                                                                                                                                                                                                                        -- Apply triggers
                                                                                                                                                                                                                        DROP TRIGGER IF EXISTS update_ad_accounts_updated_at ON ad_accounts;
                                                                                                                                                                                                                        CREATE TRIGGER update_ad_accounts_updated_at
                                                                                                                                                                                                                          BEFORE UPDATE ON ad_accounts
                                                                                                                                                                                                                            FOR EACH ROW
                                                                                                                                                                                                                              EXECUTE FUNCTION update_updated_at_column();

                                                                                                                                                                                                                              DROP TRIGGER IF EXISTS update_ad_campaigns_updated_at ON ad_campaigns;
                                                                                                                                                                                                                              CREATE TRIGGER update_ad_campaigns_updated_at
                                                                                                                                                                                                                                BEFORE UPDATE ON ad_campaigns
                                                                                                                                                                                                                                  FOR EACH ROW
                                                                                                                                                                                                                                    EXECUTE FUNCTION update_updated_at_column();

                                                                                                                                                                                                                                    DROP TRIGGER IF EXISTS update_campaign_insights_updated_at ON campaign_insights;
                                                                                                                                                                                                                                    CREATE TRIGGER update_campaign_insights_updated_at
                                                                                                                                                                                                                                      BEFORE UPDATE ON campaign_insights
                                                                                                                                                                                                                                        FOR EACH ROW
                                                                                                                                                                                                                                          EXECUTE FUNCTION update_updated_at_column();

                                                                                                                                                                                                                                          DROP TRIGGER IF EXISTS update_ad_creative_assets_updated_at ON ad_creative_assets;
                                                                                                                                                                                                                                          CREATE TRIGGER update_ad_creative_assets_updated_at
                                                                                                                                                                                                                                            BEFORE UPDATE ON ad_creative_assets
                                                                                                                                                                                                                                              FOR EACH ROW
                                                                                                                                                                                                                                                EXECUTE FUNCTION update_updated_at_column();

                                                                                                                                                                                                                                                DROP TRIGGER IF EXISTS update_campaign_recommendations_updated_at ON campaign_recommendations;
                                                                                                                                                                                                                                                CREATE TRIGGER update_campaign_recommendations_updated_at
                                                                                                                                                                                                                                                  BEFORE UPDATE ON campaign_recommendations
                                                                                                                                                                                                                                                    FOR EACH ROW
                                                                                                                                                                                                                                                      EXECUTE FUNCTION update_updated_at_column();

                                                                                                                                                                                                                                                      -- ========================================
                                                                                                                                                                                                                                                      -- Comments
                                                                                                                                                                                                                                                      -- ========================================
                                                                                                                                                                                                                                                      COMMENT ON TABLE ad_accounts IS 'Stores connected Facebook ad accounts with OAuth tokens';
                                                                                                                                                                                                                                                      COMMENT ON TABLE ad_campaigns IS 'Stores synced Facebook ad campaigns';
                                                                                                                                                                                                                                                      COMMENT ON TABLE campaign_insights IS 'Stores campaign performance metrics from Facebook Insights API';
                                                                                                                                                                                                                                                      COMMENT ON TABLE ad_creative_assets IS 'Stores creative assets (images, videos) used in ads';
                                                                                                                                                                                                                                                      COMMENT ON TABLE campaign_recommendations IS 'AI-generated recommendations for improving campaign performance';
                                                                                                                                                                                                                                                      