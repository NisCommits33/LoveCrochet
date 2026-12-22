'use client';

import { useState } from 'react';
import { createClient } from '../../../utils/supabase/client';
import { Field } from '../../form-field';
import { useToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';

// next is where the emailed link lands once it has signed the person in.
export function ForgotPasswordForm({ next = '/account/reset-password' }) {
  const toast = useToast();
  const requiredFields = useRequiredFields();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState('');

  async function submit(event) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get('email')).trim();
    setPending(true);
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/auth/callback?next=' + encodeURIComponent(next),
    });
    setPending(false);
    if (error && error.status === 429) {
      return toast.error(process.env.NODE_ENV === 'production'
        ? 'Too many reset emails were requested. Wait a few minutes, then try again.'
        : 'Rate limit (429): ' + error.message);
    }
    if (error && error.status !== 400 && error.status !== 422) {
      console.error('Password reset email failed', error.status, error.message);
      return toast.error(process.env.NODE_ENV === 'production'
        ? 'The email could not be sent. The store owner should check the email (SMTP) settings.'
        : 'Supabase error ' + error.status + ': ' + error.message);
    }
    // The same message is shown whether or not the address has an account.
    setSent(email);
    toast.success('Check your email for the reset link.');
  }

  if (sent) {
    return (
      <div className="checkout-notice" role="status">
        <p>If an account exists for <strong>{sent}</strong>, a reset link is on its way. It can take a few minutes. Check your spam folder too.</p>
        <button type="button" className="text-button" onClick={() => setSent('')}>Use a different email</button>
      </div>
    );
  }
  return (
    <form className="admin-form" {...requiredFields} onSubmit={(event) => { requiredFields.onSubmit(event); if (!event.defaultPrevented) submit(event); }}>
      <Field label="Email" required><input name="email" type="email" autoComplete="email" required /></Field>
      <button type="submit" className="button" disabled={pending}>{pending ? 'Sending…' : 'Send reset link'}</button>
    </form>
  );
}
