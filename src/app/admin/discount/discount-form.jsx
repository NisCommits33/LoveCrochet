'use client';

import { useActionState, useState } from 'react';
import { formatPrice } from '../../../lib/catalog.mjs';
import { computeMemberDiscount } from '../../../lib/member-discount.mjs';
import { Field } from '../../form-field';
import { useActionToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { saveDiscount } from './actions';

export function DiscountForm({ settings }) {
  const [result, action, pending] = useActionState(saveDiscount, {});
  const requiredFields = useRequiredFields();
  useActionToast(result, { success: 'Member discount saved', isSuccess: (value) => Boolean(value.saved) });
  const [values, setValues] = useState({
    enabled: settings.enabled, kind: settings.kind, value: String(settings.value), minimum: settings.min_subtotal ? String(settings.min_subtotal) : '',
  });
  const update = ({ target }) => setValues((current) => ({ ...current, [target.name]: target.type === 'checkbox' ? target.checked : target.value }));
  const example = 3000;
  const sample = computeMemberDiscount({
    enabled: true, kind: values.kind, value: Number(values.value) || 0, min_subtotal: Number(values.minimum) || 0,
  }, example);

  return (
    <form className="checkout-form" action={action} {...requiredFields}>
      <fieldset disabled={pending}>
        <legend>First-order discount</legend>
        <label className="sale-type-option">
          <input type="checkbox" name="enabled" checked={values.enabled} onChange={update} />
          <span><strong>Offer the discount</strong><span>Signed-in customers get it automatically on their first order. Guests do not.</span></span>
        </label>
        <div className="checkout-field-pair" style={{ marginTop: 16 }}>
          <Field label="Discount type" required>
            <select name="kind" value={values.kind} onChange={update}>
              <option value="percent">Percent off (%)</option>
              <option value="amount">Fixed amount off (NPR)</option>
            </select>
          </Field>
          <Field label={values.kind === 'percent' ? 'Percent' : 'Amount (NPR)'} required hint={values.kind === 'percent' ? 'Between 1 and 90.' : undefined}>
            <input name="value" type="number" inputMode="numeric" min="1" max={values.kind === 'percent' ? 90 : undefined} step="1" required value={values.value} onChange={update} />
          </Field>
        </div>
        <Field label="Minimum order (NPR)" optional hint="Leave blank for no minimum. The discount applies to items only, not delivery.">
          <input name="minimum" type="number" inputMode="numeric" min="0" step="1" value={values.minimum} onChange={update} />
        </Field>
        <p className="member-offer" aria-live="polite">
          Example: on a {formatPrice(example)} order the customer saves <strong>{formatPrice(sample)}</strong>{!values.enabled && ' (currently switched off)'}.
        </p>
      </fieldset>
      <button className="button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save discount'}</button>
    </form>
  );
}
