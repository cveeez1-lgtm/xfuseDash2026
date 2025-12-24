// Simple in-memory rate limiter
// For production, consider using Redis or a dedicated rate limiting service

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  /**
   * Maximum number of requests allowed
   */
  limit: number;
  /**
   * Time window in milliseconds
   */
  window: number;
  /**
   * Custom identifier (defaults to IP address)
   */
  identifier?: string;
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Rate limiter using sliding window algorithm
 */
export function rateLimit(config: RateLimitConfig, identifier: string): RateLimitResult {
  const now = Date.now();
  const key = `${identifier}`;

  // Initialize or get existing entry
  if (!store[key] || store[key].resetTime < now) {
    store[key] = {
      count: 1,
      resetTime: now + config.window,
    };

    return {
      success: true,
      limit: config.limit,
      remaining: config.limit - 1,
      reset: store[key].resetTime,
    };
  }

  // Increment counter
  store[key].count++;

  const isAllowed = store[key].count <= config.limit;
  const remaining = Math.max(0, config.limit - store[key].count);

  return {
    success: isAllowed,
    limit: config.limit,
    remaining,
    reset: store[key].resetTime,
  };
}

/**
 * Get client identifier from request
 */
export function getClientIdentifier(request: Request): string {
  // Try to get IP from various headers
  const forwarded = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip');

  const ip = forwarded?.split(',')[0] || realIp || cfConnectingIp || 'unknown';

  return ip;
}

/**
 * Rate limit presets
 */
export const RATE_LIMITS = {
  // Strict: 10 requests per minute
  STRICT: {
    limit: 10,
    window: 60 * 1000,
  },
  // Normal: 30 requests per minute
  NORMAL: {
    limit: 30,
    window: 60 * 1000,
  },
  // Lenient: 100 requests per minute
  LENIENT: {
    limit: 100,
    window: 60 * 1000,
  },
  // API: 1000 requests per hour
  API: {
    limit: 1000,
    window: 60 * 60 * 1000,
  },
} as const;
