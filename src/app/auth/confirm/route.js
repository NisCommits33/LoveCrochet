import { NextResponse } from 'next/server';
import { safeNext } from '../../../lib/customer-auth-input.mjs';
import { isSupabaseConfigured } from '../../../utils/supabase/config';
import { createClient } from '../../../utils/supabase/server';

const types = ['recovery', 'signup', 'email', 'magiclink', 'invite', 'email_change'];

// Email links land here with a token hash, so they work in any browser or device.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const next = safeNext(searchParams.get('next'), type === 'recovery' ? '/account/reset-password' : '/account');
  if (tokenHash && types.includes(type) && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(origin + next);
  }
  const retry = type === 'recovery' ? '/account/reset-password' : '/account/sign-in?error=1';
  return NextResponse.redirect(origin + retry);
}
