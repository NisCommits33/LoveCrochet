import { NextResponse } from 'next/server';
import { refreshSession } from './utils/supabase/proxy';

export function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;
  // Supabase sends failed sign-ins to the Site URL with error details. Show a friendly page instead.
  if (pathname === '/' && searchParams.has('error_code')) {
    const target = request.nextUrl.clone();
    target.pathname = '/account/sign-in';
    target.search = '?error=1';
    return NextResponse.redirect(target);
  }
  return refreshSession(request);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|crochet-hero.webp|photos/).*)'],
};
