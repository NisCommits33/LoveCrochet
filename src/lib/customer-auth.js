import { isSupabaseConfigured } from '../utils/supabase/config';
import { createClient } from '../utils/supabase/server';

function displayName(metadata, email) {
  const name = metadata?.full_name ?? metadata?.name;
  return typeof name === 'string' && name.trim() ? name.trim() : (email ?? '').split('@')[0];
}

// The signed-in shopper, or null. Pass { verify: true } where the identity decides money, such as placing an order.
export async function getCustomer({ verify = false } = {}) {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    if (verify) {
      const { data, error } = await supabase.auth.getUser();
      const user = data?.user;
      return error || !user ? null : { id: user.id, email: user.email ?? '', name: displayName(user.user_metadata, user.email) };
    }
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    return error || !claims?.sub ? null : { id: claims.sub, email: claims.email ?? '', name: displayName(claims.user_metadata, claims.email) };
  } catch {
    return null;
  }
}
