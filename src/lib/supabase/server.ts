import { createServerClient as createSupabaseServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export const createServerClient = async () => {
  const cookieStore = await cookies();

  return createSupabaseServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        async get(name: string) {
          return cookieStore.get(name)?.value;
        },
        async set(name: string, value: string, options) {
          try {
            const cookieOptions = {
              ...options,
              sameSite: 'lax' as const,
              // Don't use secure in development for embedded browsers
              secure: false,
              path: '/',
            };
            cookieStore.set({ name, value, ...cookieOptions });
          } catch (error) {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
        async remove(name: string, options) {
          try {
            const cookieOptions = {
              ...options,
              sameSite: 'lax' as const,
              // Don't use secure in development for embedded browsers
              secure: false,
              path: '/',
            };
            cookieStore.set({ name, value: '', ...cookieOptions });
          } catch (error) {
            // The `delete` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );
};
