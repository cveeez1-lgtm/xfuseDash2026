import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

/**
 * GET /api/facebook/insights
 * Fetches campaign insights from Facebook
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const datePreset = searchParams.get('date_preset') || 'last_7d';

    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user from users table
    const { data: userData } = await supabase
      .from('users')
      .select('id')
      .eq('uid', user.id)
      .single();

    if (!userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get campaigns from database
    const { data: campaigns, error: campaignsError } = await supabase
      .from('ad_campaigns')
      .select(`
        *,
        ad_accounts!inner(*)
      `)
      .eq('ad_accounts.user_id', userData.id)
      .eq('status', 'ACTIVE');

    if (campaignsError) {
      throw campaignsError;
    }

    if (!campaigns || campaigns.length === 0) {
      return NextResponse.json({ insights: [] });
    }

    const allInsights = [];

    // Fetch insights for each campaign
    for (const campaign of campaigns) {
      try {
        const insightsResponse = await fetch(
          `https://graph.facebook.com/v18.0/${campaign.fb_campaign_id}/insights?fields=spend,impressions,clicks,reach,frequency,cpm,cpc,ctr,actions,action_values,cost_per_action_type&date_preset=${datePreset}&access_token=${campaign.ad_accounts.access_token}`
        );

        const insightsData = await insightsResponse.json();

        if (insightsData.data && insightsData.data.length > 0) {
          const insight = insightsData.data[0];

          // Extract conversion data
          const conversions = insight.actions?.find((a: any) => a.action_type === 'purchase')?.value || 0;
          const conversionValue = insight.action_values?.find((a: any) => a.action_type === 'purchase')?.value || 0;

          // Store in database
          const { error } = await supabase
            .from('campaign_insights')
            .upsert({
              campaign_id: campaign.id,
              date_start: insight.date_start,
              date_stop: insight.date_stop,
              spend: parseFloat(insight.spend || 0),
              impressions: parseInt(insight.impressions || 0),
              clicks: parseInt(insight.clicks || 0),
              reach: parseInt(insight.reach || 0),
              frequency: parseFloat(insight.frequency || 0),
              cpm: parseFloat(insight.cpm || 0),
              cpc: parseFloat(insight.cpc || 0),
              ctr: parseFloat(insight.ctr || 0),
              conversions: parseInt(conversions),
              purchase_value: parseFloat(conversionValue),
              roas: conversionValue > 0 ? parseFloat(conversionValue) / parseFloat(insight.spend || 1) : 0,
            }, {
              onConflict: 'campaign_id,date_start,date_stop'
            });

          if (!error) {
            allInsights.push({
              campaign_id: campaign.fb_campaign_id,
              campaign_name: campaign.fb_campaign_name,
              ...insight,
            });
          }
        }
      } catch (error) {
        console.error(`Error fetching insights for campaign ${campaign.fb_campaign_id}:`, error);
      }
    }

    return NextResponse.json({ insights: allInsights, count: allInsights.length });

  } catch (error: any) {
    console.error('Error fetching insights:', error);
    return NextResponse.json(
      { error: 'Failed to fetch insights', message: error.message },
      { status: 500 }
    );
  }
}
