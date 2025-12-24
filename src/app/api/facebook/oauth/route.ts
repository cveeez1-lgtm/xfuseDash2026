import { NextRequest, NextResponse } from 'next/server';

/**
 * Facebook OAuth Redirect Endpoint
 * This endpoint initiates the OAuth flow with Facebook
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  // Facebook App credentials (should be in environment variables)
  const FB_APP_ID = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID;
  const REDIRECT_URI = `${process.env.NEXT_PUBLIC_APP_URL}/api/facebook/callback`;

  // Required permissions for Marketing API
  const PERMISSIONS = [
    'ads_read',
    'ads_management',
    'read_insights',
    'business_management',
  ].join(',');

  // Build Facebook OAuth URL
  const facebookAuthUrl = new URL('https://www.facebook.com/v18.0/dialog/oauth');
  facebookAuthUrl.searchParams.set('client_id', FB_APP_ID || '');
  facebookAuthUrl.searchParams.set('redirect_uri', REDIRECT_URI);
  facebookAuthUrl.searchParams.set('scope', PERMISSIONS);
  facebookAuthUrl.searchParams.set('response_type', 'code');
  facebookAuthUrl.searchParams.set('state', 'random_state_string'); // Should be randomly generated

  // Redirect to Facebook
  return NextResponse.redirect(facebookAuthUrl.toString());
}
