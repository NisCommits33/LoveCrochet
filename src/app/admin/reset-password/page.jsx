import Link from 'next/link';
import { getAdminUser } from '../../../lib/admin-auth';
import { ResetPasswordForm } from '../../account/reset-password/reset-form';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Choose a new staff password', robots: { index: false } };

export default async function AdminResetPasswordPage() {
  // The reset link signs the person in. Only an allowed staff account may continue here.
  const admin = await getAdminUser();
  return (
    <AuthShell staff>
      <div className="admin-panel admin-sign-in">
        <h1>New password</h1>
        {admin ? <>
          <p>Choose a new password for {admin.email}.</p>
          <ResetPasswordForm destination="/admin" />
        </> : <>
          <p>This reset link has expired or was already used. Request a new one to continue.</p>
          <Link className="button" href="/admin/forgot-password">Request a new link</Link>
        </>}
      </div>
    </AuthShell>
  );
}
