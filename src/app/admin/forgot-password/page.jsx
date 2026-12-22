import Link from 'next/link';
import { isAdminConfigured } from '../../../lib/admin-auth';
import { ForgotPasswordForm } from '../../account/forgot-password/forgot-form';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Reset staff password', robots: { index: false } };

export default function AdminForgotPasswordPage() {
  return (
    <AuthShell staff>
      <div className="admin-panel admin-sign-in">
        <h1>Reset password</h1>
        <p>Enter your staff email. We will send you a link to choose a new password.</p>
        {isAdminConfigured() ? <ForgotPasswordForm next="/admin/reset-password" /> : <p>Admin access is unavailable until the owner configures an account.</p>}
        <p className="small"><Link href="/admin/sign-in">Back to sign in</Link></p>
      </div>
    </AuthShell>
  );
}
