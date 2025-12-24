import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

/**
 * Facebook OAuth Callback Endpoint
 * This endpoint receives the OAuth code from Facebook and exchanges it for an access token
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');

  // Handle OAuth errors
  if (error) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/ad-insights?error=${error}&description=${errorDescription}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/ad-insights?error=missing_code`
    );
  }

  try {
    const FB_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
    const FB_APP_SECRET = process.env.FACEBOOK_APP_SECRET;
    const REDIRECT_URI = `${process.env.NEXT_PUBLIC_APP_URL}/api/facebook/callback`;

    // Exchange code for access token
    const tokenUrl = new URL('https://graph.facebook.com/v18.0/oauth/access_token');
    tokenUrl.searchParams.set('client_id', FB_APP_ID || '');
    tokenUrl.searchParams.set('client_secret', FB_APP_SECRET || '');
    tokenUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    tokenUrl.searchParams.set('code', code);

    const tokenResponse = await fetch(tokenUrl.toString());
    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      throw new Error(tokenData.error.message);
    }

    const accessToken = tokenData.access_token;

    // Get user's ad accounts
    const adAccountsResponse = await fetch(
      `https://graph.facebook.com/v18.0/me/adaccounts?fields=id,name,account_id,currency,timezone_name,account_status&access_token=${accessToken}`
    );
    const adAccountsData = await adAccountsResponse.json();

    // Get current user
    const supabase = await createServerClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      throw new Error('User not authenticated');
    }

    // Get user from users table
    const { data: userData } = await supabase
      .from('users')
      .select('id')
      .eq('uid', user.id)
      .single();

    if (!userData) {
      throw new Error('User not found');
    }

    // Store ad accounts in database
    const accounts = adAccountsData.data || [];

    for (const account of accounts) {
      await supabase
        .from('ad_accounts')
        .upsert({
          user_id: userData.id,
          fb_account_id: account.id,
          fb_account_name: account.name,
          access_token: accessToken,
          currency: account.currency,
          timezone: account.timezone_name,
          status: 'active',
        }, {
          onConflict: 'fb_account_id'
        });
    }

    // Redirect to ad insights page
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/ad-insights?success=true&accounts=${accounts.length}`
    );

  } catch (error: any) {
    console.error('Facebook OAuth callback error:', error);
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/ad-insights?error=oauth_failed&message=${encodeURIComponent(error.message)}`
    );
  }
}
