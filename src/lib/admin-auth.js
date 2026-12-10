import { redirect } from 'next/navigation';
import { createClient } from '../utils/supabase/server';
import { isSupabaseConfigured } from '../utils/supabase/config';
import { isAllowedAdmin } from './admin-catalog-input.mjs';

export function isAdminConfigured() {
  return isSupabaseConfigured() && Boolean(process.env.ADMIN_USER_IDS?.trim());
}

export async function getAdminUser() {
  if (!isAdminConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return !error && isAllowedAdmin(data.user?.id, process.env.ADMIN_USER_IDS) ? data.user : null;
}

export function adminSignInDestination(next) {
  if (typeof next === 'string' && /^\/admin\/(?:delivery-quotes\?request=LCQ|custom-requests\?request=LCC)-[A-F0-9]{16}$/.test(next)) return next;
  return ['/admin/delivery-quotes', '/admin/products', '/admin/custom-requests'].includes(next) ? next : '/admin';
}

export async function requireAdmin(next) {
  const user = await getAdminUser();
  if (!user) {
    const destination = adminSignInDestination(next);
    redirect(destination === '/admin' ? '/admin/sign-in' : '/admin/sign-in?next=' + encodeURIComponent(destination));
  }
  return user;
}
