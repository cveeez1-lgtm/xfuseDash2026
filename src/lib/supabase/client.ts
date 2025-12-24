import { createBrowserClient as createSupabaseBrowserClient } from '@supabase/ssr';

// Custom storage adapter that uses cookies instead of localStorage
const cookieStorage = {
  getItem: (key: string): string | null => {
    if (typeof document === 'undefined') return null;
    const cookie = document.cookie
      .split('; ')
      .find(row => row.startsWith(`${key}=`));
    return cookie ? decodeURIComponent(cookie.split('=')[1]) : null;
  },
  setItem: (key: string, value: string): void => {
    if (typeof document === 'undefined') return;
    const maxAge = 60 * 60 * 24 * 365; // 1 year
    document.cookie = `${key}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`;
  },
  removeItem: (key: string): void => {
    if (typeof document === 'undefined') return;
    document.cookie = `${key}=; path=/; max-age=0; samesite=lax`;
  },
};

export const createClient = () =>
  createSupabaseBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        // Use custom cookie storage instead of localStorage for embedded browsers
        storage: cookieStorage,
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
      cookies: {
        get(name: string) {
          if (typeof document !== 'undefined') {
            const cookie = document.cookie
              .split('; ')
              .find(row => row.startsWith(`${name}=`));
            return cookie ? decodeURIComponent(cookie.split('=')[1]) : undefined;
          }
          return undefined;
        },
        set(name: string, value: string, options) {
          if (typeof document !== 'undefined') {
            const cookieOptions = {
              path: '/',
              sameSite: 'lax' as const,
              // Don't use secure in development for embedded browsers
              secure: false,
              ...options,
            };

            let cookie = `${name}=${encodeURIComponent(value)}`;
            if (cookieOptions.path) cookie += `; path=${cookieOptions.path}`;
            if (cookieOptions.maxAge) cookie += `; max-age=${cookieOptions.maxAge}`;
            if (cookieOptions.sameSite) cookie += `; samesite=${cookieOptions.sameSite}`;
            if (cookieOptions.secure) cookie += '; secure';

            document.cookie = cookie;
          }
        },
        remove(name: string, options) {
          if (typeof document !== 'undefined') {
            const cookieOptions = {
              path: '/',
              sameSite: 'lax' as const,
              ...options,
              maxAge: 0,
            };

            let cookie = `${name}=; max-age=0`;
            if (cookieOptions.path) cookie += `; path=${cookieOptions.path}`;
            if (cookieOptions.sameSite) cookie += `; samesite=${cookieOptions.sameSite}`;

            document.cookie = cookie;
          }
        },
      },
    }
  );

// Alias for consistency
export const createBrowserClient = createClient;
