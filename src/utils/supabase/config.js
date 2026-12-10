const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured() {
  return Boolean(url && publishableKey);
}

export function getSupabaseConfig() {
  if (!isSupabaseConfigured()) {
    throw new Error('Set the Supabase URL and publishable key to use Supabase Auth.');
  }

  return { url, publishableKey };
}
