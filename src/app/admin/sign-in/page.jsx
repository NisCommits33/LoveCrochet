import { redirect } from 'next/navigation';
import { adminSignInDestination, getAdminUser, isAdminConfigured } from '../../../lib/admin-auth';
import { SignInForm } from '../forms';

export const metadata = { title: 'Admin sign-in' };

export default async function AdminSignInPage({ searchParams }) {
  const destination = adminSignInDestination((await searchParams).next);
  if (await getAdminUser()) redirect(destination);

  return (
    <div className="container studio-sign-in-page">
      <div className="admin-panel admin-sign-in">
        <h1>Admin sign-in</h1>
        <p>Sign in to manage products and delivery quotes.</p>
        {isAdminConfigured() ? <SignInForm destination={destination} /> : <p>Admin access is unavailable until the owner configures an account.</p>}
      </div>
    </div>
  );
}
