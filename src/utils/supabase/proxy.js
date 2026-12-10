import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import { getSupabaseConfig, isSupabaseConfigured } from './config';

export async function refreshSession(request) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured()) return response;

  const { url, publishableKey } = getSupabaseConfig();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, cacheHeaders = {}) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        const refreshedResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) {
          refreshedResponse.cookies.set(cookie);
        }
        for (const { name, value, options } of cookiesToSet) {
          refreshedResponse.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(cacheHeaders)) {
          refreshedResponse.headers.set(name, value);
        }
        refreshedResponse.headers.set('Cache-Control', 'private, no-store');
        response = refreshedResponse;
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}
