import Link from 'next/link';
import { getCustomer } from '../../../lib/customer-auth';
import { ResetPasswordForm } from './reset-form';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Choose a new password' };

export default async function ResetPasswordPage() {
  const customer = await getCustomer({ verify: true });
  return (
    <AuthShell>
      <div className="admin-panel admin-sign-in">
        <h1>New password</h1>
        {customer ? <>
          <p>Choose a new password for {customer.email}.</p>
          <ResetPasswordForm />
        </> : <>
          <p>This reset link has expired or was already used. Request a new one to continue.</p>
          <Link className="button" href="/account/forgot-password">Request a new link</Link>
        </>}
      </div>
    </AuthShell>
  );
}
