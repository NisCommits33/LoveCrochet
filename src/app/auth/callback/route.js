import { NextResponse } from 'next/server';
import { safeNext } from '../../../lib/customer-auth-input.mjs';
import { isSupabaseConfigured } from '../../../utils/supabase/config';
import { createClient } from '../../../utils/supabase/server';

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const next = safeNext(searchParams.get('next'));
  const code = searchParams.get('code');
  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + next);
  }
  // A failed staff reset link shows the staff page's "link expired" message.
  if (next === '/admin/reset-password') return NextResponse.redirect(origin + next);
  return NextResponse.redirect(origin + '/account/sign-in?error=1&next=' + encodeURIComponent(next));
}
