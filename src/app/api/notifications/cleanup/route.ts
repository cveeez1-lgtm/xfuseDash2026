import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { rateLimit, getClientIdentifier, RATE_LIMITS } from '@/lib/rate-limiter';

/**
 * Manual notification cleanup endpoint
 * Only accessible by admins
 */
export async function POST(request: NextRequest) {
  try {
    // Apply strict rate limiting for cleanup operations
    const identifier = getClientIdentifier(request);
    const rateLimitResult = rateLimit(RATE_LIMITS.STRICT, `notifications:cleanup:${identifier}`);

    if (!rateLimitResult.success) {
      return NextResponse.json(
        {
          error: 'Too many requests. Please try again later.',
          limit: rateLimitResult.limit,
          reset: new Date(rateLimitResult.reset).toISOString(),
        },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitResult.limit.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': rateLimitResult.reset.toString(),
            'Retry-After': Math.ceil((rateLimitResult.reset - Date.now()) / 1000).toString(),
          },
        }
      );
    }

    const supabase = await createServerClient();

    // Verify authentication
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user details from users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, role')
      .eq('uid', user.id)
      .single();

    if (userError || !userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Only admins can run cleanup
    if (userData.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Only admins can run cleanup operations' },
        { status: 403 }
      );
    }

    // Execute cleanup function
    const { data: result, error: cleanupError } = await supabase.rpc(
      'cleanup_old_notifications_with_logging',
      {
        p_cleanup_type: 'manual',
        p_executed_by: userData.id,
      }
    );

    if (cleanupError) {
      console.error('Error running cleanup:', cleanupError);
      return NextResponse.json(
        { error: 'Failed to run cleanup', details: cleanupError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        result,
        message: 'Notification cleanup completed successfully',
      },
      {
        headers: {
          'X-RateLimit-Limit': rateLimitResult.limit.toString(),
          'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
          'X-RateLimit-Reset': rateLimitResult.reset.toString(),
        },
      }
    );
  } catch (error) {
    console.error('Error in notification cleanup API:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Get cleanup history/logs
 * Only accessible by admins
 */
export async function GET(request: NextRequest) {
  try {
    // Apply rate limiting
    const identifier = getClientIdentifier(request);
    const rateLimitResult = rateLimit(RATE_LIMITS.NORMAL, `notifications:cleanup-logs:${identifier}`);

    if (!rateLimitResult.success) {
      return NextResponse.json(
        {
          error: 'Too many requests. Please try again later.',
        },
        { status: 429 }
      );
    }

    const supabase = await createServerClient();

    // Verify authentication
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user details
    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('uid', user.id)
      .single();

    if (!userData || userData.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Only admins can view cleanup logs' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    // Get cleanup logs
    const { data: logs, error } = await supabase
      .from('notification_cleanup_logs')
      .select('*')
      .order('executed_at', { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json(
        { error: 'Failed to fetch cleanup logs', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      logs,
      count: logs?.length || 0,
    });
  } catch (error) {
    console.error('Error fetching cleanup logs:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
