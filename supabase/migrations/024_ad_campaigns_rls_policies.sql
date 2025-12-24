-- Migration: RLS Policies for Ad Campaigns System
-- Description: Row-level security policies for ad accounts and campaigns
-- Created: 2025

-- ========================================
-- Enable RLS
-- ========================================
ALTER TABLE ad_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_creative_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_recommendations ENABLE ROW LEVEL SECURITY;

-- ========================================
-- Helper function to check if user is admin or media_buyer
-- ========================================
CREATE OR REPLACE FUNCTION is_admin_or_media_buyer()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM users
    WHERE uid::text = auth.uid()::text
    AND role IN ('admin', 'media_buyer')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- Policies for ad_accounts
-- ========================================

-- Admin and media buyers can view all ad accounts
CREATE POLICY "Admin and media buyers can view all ad accounts"
  ON ad_accounts FOR SELECT
  USING (is_admin_or_media_buyer());

-- Users can view their own connected ad accounts
CREATE POLICY "Users can view their own ad accounts"
  ON ad_accounts FOR SELECT
  USING (
    user_id IN (
      SELECT id FROM users WHERE uid::text = auth.uid()::text
    )
  );

-- Admin and media buyers can insert ad accounts
CREATE POLICY "Admin and media buyers can insert ad accounts"
  ON ad_accounts FOR INSERT
  WITH CHECK (is_admin_or_media_buyer());

-- Admin and media buyers can update ad accounts
CREATE POLICY "Admin and media buyers can update ad accounts"
  ON ad_accounts FOR UPDATE
  USING (is_admin_or_media_buyer())
  WITH CHECK (is_admin_or_media_buyer());

-- Only admins can delete ad accounts
CREATE POLICY "Only admins can delete ad accounts"
  ON ad_accounts FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE uid::text = auth.uid()::text
      AND role = 'admin'
    )
  );

-- ========================================
-- Policies for ad_campaigns
-- ========================================

-- Admin and media buyers can view all campaigns
CREATE POLICY "Admin and media buyers can view all campaigns"
  ON ad_campaigns FOR SELECT
  USING (is_admin_or_media_buyer());

-- Users can view campaigns from their connected ad accounts
CREATE POLICY "Users can view their own campaigns"
  ON ad_campaigns FOR SELECT
  USING (
    ad_account_id IN (
      SELECT id FROM ad_accounts
      WHERE user_id IN (
        SELECT id FROM users WHERE uid::text = auth.uid()::text
      )
    )
  );

-- Admin and media buyers can manage campaigns
CREATE POLICY "Admin and media buyers can insert campaigns"
  ON ad_campaigns FOR INSERT
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can update campaigns"
  ON ad_campaigns FOR UPDATE
  USING (is_admin_or_media_buyer())
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can delete campaigns"
  ON ad_campaigns FOR DELETE
  USING (is_admin_or_media_buyer());

-- ========================================
-- Policies for campaign_insights
-- ========================================

-- Admin and media buyers can view all insights
CREATE POLICY "Admin and media buyers can view all insights"
  ON campaign_insights FOR SELECT
  USING (is_admin_or_media_buyer());

-- Users can view insights from their campaigns
CREATE POLICY "Users can view their campaign insights"
  ON campaign_insights FOR SELECT
  USING (
    campaign_id IN (
      SELECT c.id FROM ad_campaigns c
      JOIN ad_accounts a ON c.ad_account_id = a.id
      WHERE a.user_id IN (
        SELECT id FROM users WHERE uid::text = auth.uid()::text
      )
    )
  );

-- Admin and media buyers can manage insights
CREATE POLICY "Admin and media buyers can insert insights"
  ON campaign_insights FOR INSERT
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can update insights"
  ON campaign_insights FOR UPDATE
  USING (is_admin_or_media_buyer())
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can delete insights"
  ON campaign_insights FOR DELETE
  USING (is_admin_or_media_buyer());

-- ========================================
-- Policies for ad_creative_assets
-- ========================================

-- Admin and media buyers can view all creative assets
CREATE POLICY "Admin and media buyers can view all creative assets"
  ON ad_creative_assets FOR SELECT
  USING (is_admin_or_media_buyer());

-- Users can view creative assets from their campaigns
CREATE POLICY "Users can view their creative assets"
  ON ad_creative_assets FOR SELECT
  USING (
    ad_account_id IN (
      SELECT id FROM ad_accounts
      WHERE user_id IN (
        SELECT id FROM users WHERE uid::text = auth.uid()::text
      )
    )
  );

-- Admin and media buyers can manage creative assets
CREATE POLICY "Admin and media buyers can insert creative assets"
  ON ad_creative_assets FOR INSERT
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can update creative assets"
  ON ad_creative_assets FOR UPDATE
  USING (is_admin_or_media_buyer())
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can delete creative assets"
  ON ad_creative_assets FOR DELETE
  USING (is_admin_or_media_buyer());

-- ========================================
-- Policies for campaign_recommendations
-- ========================================

-- Admin and media buyers can view all recommendations
CREATE POLICY "Admin and media buyers can view all recommendations"
  ON campaign_recommendations FOR SELECT
  USING (is_admin_or_media_buyer());

-- Users can view recommendations for their campaigns
CREATE POLICY "Users can view their campaign recommendations"
  ON campaign_recommendations FOR SELECT
  USING (
    ad_account_id IN (
      SELECT id FROM ad_accounts
      WHERE user_id IN (
        SELECT id FROM users WHERE uid::text = auth.uid()::text
      )
    )
  );

-- Admin and media buyers can manage recommendations
CREATE POLICY "Admin and media buyers can insert recommendations"
  ON campaign_recommendations FOR INSERT
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can update recommendations"
  ON campaign_recommendations FOR UPDATE
  USING (is_admin_or_media_buyer())
  WITH CHECK (is_admin_or_media_buyer());

CREATE POLICY "Admin and media buyers can delete recommendations"
  ON campaign_recommendations FOR DELETE
  USING (is_admin_or_media_buyer());

-- ========================================
-- Comments
-- ========================================
COMMENT ON FUNCTION is_admin_or_media_buyer() IS 'Helper function to check if the current user is an admin or media buyer';
