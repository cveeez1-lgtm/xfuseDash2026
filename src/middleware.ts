import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options) {
          // Set cookie options for embedded/iframe contexts
          const cookieOptions = {
            ...options,
            sameSite: 'lax' as const,
            // Don't use secure in development for embedded browsers
            secure: false,
            path: '/',
          };
          request.cookies.set({ name, value, ...cookieOptions });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value, ...cookieOptions });
        },
        remove(name: string, options) {
          const cookieOptions = {
            ...options,
            sameSite: 'lax' as const,
            // Don't use secure in development for embedded browsers
            secure: false,
            path: '/',
          };
          request.cookies.set({ name, value: '', ...cookieOptions });
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          response.cookies.set({ name, value: '', ...cookieOptions });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Protected routes - require authentication
  const protectedRoutes = ['/dashboard', '/clients', '/users', '/attendance', '/media-buyer',
                          '/accounts', '/courses', '/chat', '/notifications',
                          '/reports', '/transactions', '/settings', '/profile'];

  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));

  // Redirect to login if not authenticated and accessing protected route
  if (!user && isProtectedRoute) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect to dashboard if authenticated and trying to access login or home
  if (user && (pathname === '/login' || pathname === '/')) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Redirect home to login if not authenticated
  if (!user && pathname === '/') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
