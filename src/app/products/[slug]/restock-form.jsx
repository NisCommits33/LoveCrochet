'use client';

import { useActionState } from 'react';
import { Field } from '../../form-field';
import { useActionToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { requestRestockEmail } from './actions';

export function RestockForm({ variant }) {
  const [result, action, pending] = useActionState(requestRestockEmail, {});
  const requiredFields = useRequiredFields();
  useActionToast(result);
  if (result.saved) {
    return <p className="restock-form" role="status">We’ll email you once when {variant.colorName} · {variant.size} is back.</p>;
  }
  return (
    <form action={action} className="restock-form" {...requiredFields}>
      <input type="hidden" name="variantId" value={variant.id} />
      <Field label="Email me when it’s back" required hint="One email about this option, then we delete your address.">
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </Field>
      <button className="button studio-secondary" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Email me'}</button>
    </form>
  );
}
