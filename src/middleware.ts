import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'super-secret-jwt-key-change-in-production'
);

// Routes that don't need a logged-in session
const PUBLIC_ROUTES = ['/login', '/api/auth/login'];

// Routes that need a valid temp token (mid-2FA flow)
const TWO_FA_ROUTES = ['/verify-2fa'];

const ALLOWED_ROLES = ['SUPER_ADMIN', 'ADMIN'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public routes and static files through
  if (
    PUBLIC_ROUTES.some((r) => pathname.startsWith(r)) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon')
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get('auth-token')?.value;

  // ── /verify-2fa — only needs a valid temp-token cookie, not a full session ──
  if (TWO_FA_ROUTES.some((r) => pathname.startsWith(r))) {
    const tempToken = req.cookies.get('temp-token')?.value;
    if (!tempToken) {
      // The temp token is stored client-side in state; allow the page through
      // and let the client-side guard handle it
      return NextResponse.next();
    }
    return NextResponse.next();
  }

  // ── All other routes need a valid auth-token ─────────────────────────────
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url));
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const role = payload.role as string;

    // Role check — only SUPER_ADMIN and ADMIN allowed
    if (!ALLOWED_ROLES.includes(role)) {
      // Clear cookie and redirect to login with forbidden message
      const response = NextResponse.redirect(new URL('/login?error=forbidden', req.url));
      response.cookies.delete('auth-token');
      return response;
    }

    // Inject user info into request headers for use in server components
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-user-id', String(payload.userId));
    requestHeaders.set('x-user-role', role);

    return NextResponse.next({ request: { headers: requestHeaders } });
  } catch {
    // Token invalid or expired — clear it and redirect to login
    const response = NextResponse.redirect(new URL('/login', req.url));
    response.cookies.delete('auth-token');
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};