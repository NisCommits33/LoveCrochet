import Link from 'next/link';
import { isSupabaseConfigured } from '../../../utils/supabase/config';
import { ForgotPasswordForm } from './forgot-form';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Reset your password' };

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <div className="admin-panel admin-sign-in">
        <h1>Reset password</h1>
        <p>Enter the email you signed up with. We will send you a link to choose a new password.</p>
        {isSupabaseConfigured() ? <ForgotPasswordForm /> : <p>Accounts are not available yet.</p>}
        <p className="small"><Link href="/account/sign-in">Back to sign in</Link></p>
      </div>
    </AuthShell>
  );
}
