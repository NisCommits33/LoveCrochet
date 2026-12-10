'use client';

import { useActionState } from 'react';
import { nextOrderStatuses, orderStatuses } from '../../../lib/order.mjs';
import { Field } from '../../form-field';
import { useActionToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { saveOrder } from './actions';

export function OrderForm({ order }) {
  const [result, action, pending] = useActionState(saveOrder.bind(null, order.reference, order.status), {});
  const requiredFields = useRequiredFields();
  useActionToast(result, { success: 'Order saved', isSuccess: (value) => Boolean(value.saved) });
  const next = nextOrderStatuses[order.status];
  return (
    <form className="checkout-form" action={action} {...requiredFields}>
      <fieldset disabled={pending}>
        <legend>Update order</legend>
        <div className="checkout-field-pair">
          <Field label="Delivery fee (NPR)" optional hint="Set once agreed with the shopper."><input name="fee" type="number" inputMode="numeric" min="0" max="2147483647" step="1" defaultValue={order.delivery_fee ?? ''} /></Field>
          <Field label="Status">
            <select name="status" defaultValue={order.status}>
              <option value={order.status}>{orderStatuses[order.status]} (current)</option>
              {next.map((value) => <option key={value} value={value}>{orderStatuses[value]}</option>)}
            </select>
          </Field>
        </div>
        <p className="small">Cancelling an order returns its items to stock.</p>
      </fieldset>
      <button className="button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save order'}</button>
    </form>
  );
}
