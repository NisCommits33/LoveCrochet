import Link from 'next/link';
import { redirect } from 'next/navigation';
import { adminSignInDestination, getAdminUser, isAdminConfigured } from '../../../lib/admin-auth';
import { SignInForm } from '../forms';
import { AuthShell } from '../../auth-shell';

export const metadata = { title: 'Admin sign-in' };

export default async function AdminSignInPage({ searchParams }) {
  const destination = adminSignInDestination((await searchParams).next);
  if (await getAdminUser()) redirect(destination);

  return (
    <AuthShell staff>
      <div className="admin-panel admin-sign-in">
        <h1>Admin sign-in</h1>
        <p>Sign in to manage products and delivery quotes.</p>
        {isAdminConfigured() ? <>
          <SignInForm destination={destination} />
          <p className="small forgot-link"><Link href="/admin/forgot-password">Forgot your password?</Link></p>
        </> : <p>Admin access is unavailable until the owner configures an account.</p>}
      </div>
    </AuthShell>
  );
}
