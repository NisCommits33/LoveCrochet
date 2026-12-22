'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '../../../utils/supabase/client';
import { Field } from '../../form-field';
import { useToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';

export function ResetPasswordForm({ destination = '/account' }) {
  const router = useRouter();
  const toast = useToast();
  const requiredFields = useRequiredFields();
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password'));
    if (password !== String(form.get('confirm'))) return toast.error('The two passwords do not match.');
    setPending(true);
    const { error } = await createClient().auth.updateUser({ password });
    setPending(false);
    if (error) return toast.error(error.message.length < 120 ? error.message : 'We could not change your password.');
    toast.success('Password changed');
    router.push(destination);
    router.refresh();
  }

  return (
    <form className="admin-form" {...requiredFields} onSubmit={(event) => { requiredFields.onSubmit(event); if (!event.defaultPrevented) submit(event); }}>
      <Field label="New password" required hint="At least 8 characters."><input name="password" type="password" autoComplete="new-password" required minLength={8} /></Field>
      <Field label="Confirm new password" required><input name="confirm" type="password" autoComplete="new-password" required minLength={8} /></Field>
      <button type="submit" className="button" disabled={pending}>{pending ? 'Saving…' : 'Change password'}</button>
    </form>
  );
}
