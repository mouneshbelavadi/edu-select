import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import type { NextRequest } from 'next/server';

export async function middleware(req: NextRequest) {
  const isLowData = req.headers.get('save-data') === 'on';
  const path = req.nextUrl.pathname;
  if (isLowData && (path.startsWith('/images/') || path === '/_next/image')) {
    const response = NextResponse.rewrite(new URL('/low-data.png', req.url));
    response.headers.set('Vary', 'Save-Data');
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }
  if (!path.startsWith('/admin/')) {
    const response = NextResponse.next();
    response.cookies.set('eduselect-low-data', isLowData ? '1' : '0', { path: '/', sameSite: 'lax', maxAge: 86400 });
    return response;
  }
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    throw new Error('NEXTAUTH_SECRET environment variable is missing in production');
  }

  const token = await getToken({
    req,
    secret: secret || 'development-secret-key-32-chars-minimum-length',
  });
  const { pathname } = req.nextUrl;

  // Let /admin and /admin/login load directly so http://localhost:3000/admin is always accessible
  const protectedAdminPrefixes = ['/admin/users', '/admin/settings', '/admin/reports', '/admin/states'];
  const isProtectedAdminRoute = protectedAdminPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isProtectedAdminRoute) {
    if (!token || token.role !== 'ADMIN') {
      const adminLoginUrl = new URL('/admin', req.url);
      return NextResponse.redirect(adminLoginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/users/:path*',
    '/admin/settings/:path*',
    '/admin/reports/:path*',
    '/admin/states/:path*',
    '/images/:path*',
    '/_next/image',
    '/',
    '/states/:path*',
    '/cost-calculator',
    '/documents',
  ],
};
