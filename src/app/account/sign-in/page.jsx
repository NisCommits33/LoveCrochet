import { redirect } from 'next/navigation';
import { getCustomer } from '../../../lib/customer-auth';
import { safeNext } from '../../../lib/customer-auth-input.mjs';
import { isSupabaseConfigured } from '../../../utils/supabase/config';
import { CustomerSignIn } from './sign-in-form';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Sign in' };

export default async function CustomerSignInPage({ searchParams }) {
  const params = await searchParams;
  const next = safeNext(params.next, '/account');
  if (await getCustomer()) redirect(next);

  return (
    <AuthShell>
      <div className="admin-panel admin-sign-in">
        <h1>Welcome</h1>
        <p>Sign in or create an account to get member benefits. You can always check out as a guest.</p>
        {params.error && <p className="checkout-notice">Sign-in did not finish. Open the site at the same address you started from (for example always localhost:3000) and try once more.</p>}
        {isSupabaseConfigured() ? <CustomerSignIn next={next} /> : <p>Accounts are not available yet.</p>}
      </div>
    </AuthShell>
  );
}
