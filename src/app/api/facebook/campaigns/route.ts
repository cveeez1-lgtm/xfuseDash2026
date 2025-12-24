import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

/**
 * GET /api/facebook/campaigns
 * Fetches campaigns from Facebook for all connected ad accounts
 */
export async function GET(request: NextRequest) {
  try {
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

    // Get connected ad accounts
    const { data: adAccounts, error: accountsError } = await supabase
      .from('ad_accounts')
      .select('*')
      .eq('user_id', userData.id)
      .eq('status', 'active');

    if (accountsError) {
      throw accountsError;
    }

    if (!adAccounts || adAccounts.length === 0) {
      return NextResponse.json({ campaigns: [] });
    }

    const allCampaigns = [];

    // Fetch campaigns for each ad account
    for (const account of adAccounts) {
      try {
        const campaignsResponse = await fetch(
          `https://graph.facebook.com/v18.0/${account.fb_account_id}/campaigns?fields=id,name,status,objective,daily_budget,lifetime_budget,start_time,stop_time,created_time,updated_time&access_token=${account.access_token}`
        );

        const campaignsData = await campaignsResponse.json();

        if (campaignsData.data) {
          // Store campaigns in database
          for (const campaign of campaignsData.data) {
            const { error } = await supabase
              .from('ad_campaigns')
              .upsert({
                ad_account_id: account.id,
                fb_campaign_id: campaign.id,
                fb_campaign_name: campaign.name,
                objective: campaign.objective,
                status: campaign.status,
                daily_budget: campaign.daily_budget ? parseFloat(campaign.daily_budget) / 100 : null,
                lifetime_budget: campaign.lifetime_budget ? parseFloat(campaign.lifetime_budget) / 100 : null,
                start_time: campaign.start_time,
                stop_time: campaign.stop_time,
                fb_created_time: campaign.created_time,
                fb_updated_time: campaign.updated_time,
              }, {
                onConflict: 'ad_account_id,fb_campaign_id'
              });

            if (!error) {
              allCampaigns.push(campaign);
            }
          }
        }
      } catch (error) {
        console.error(`Error fetching campaigns for account ${account.fb_account_id}:`, error);
      }
    }

    return NextResponse.json({ campaigns: allCampaigns, count: allCampaigns.length });

  } catch (error: any) {
    console.error('Error fetching campaigns:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaigns', message: error.message },
      { status: 500 }
    );
  }
}
