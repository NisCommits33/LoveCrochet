'use client';

import { useActionState, useState } from 'react';
import { deliveryHandoffs, deliveryMethods } from '../../../lib/delivery-quote.mjs';
import { saveOffer } from './actions';
import { PrivateQuoteLink } from '../private-quote-link';
import { useActionToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { Field } from '../../form-field';
import { Step, StepActions, StepProgress } from '../../multi-step';
import { useSteps } from '../../use-steps';

export function OfferForm({ request }) {
  const [result, action, pending] = useActionState(async (previous, form) => {
    const next = await saveOffer(request.reference, form);
    return next.error ? { ...previous, error: next.error } : next;
  }, {});
  const steps = useSteps(['Fee and method', 'Timing and handoff']);
  const requiredFields = useRequiredFields({ onStep: steps.go });
  useActionToast(result, { success: 'Delivery quote saved', isSuccess: (value) => value.revision !== undefined });
  const [terms, setTerms] = useState({
    fee: request.fee ?? '', method: request.quoted_method ?? request.method,
    timeframe: request.timeframe ?? '', handoff: request.handoff ?? '', notes: request.notes ?? '',
  });
  const latestRevision = Math.max(request.quote_revision, result.revision ?? 0);

  function update(event) {
    const { name, value } = event.target;
    setTerms((previous) => ({ ...previous, [name]: value }));
  }

  return (
    <div className="delivery-offer-editor">
      <PrivateQuoteLink path={latestRevision === result.revision ? result.path : undefined} />
      <form className="checkout-form" action={action} ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields}>
        <StepProgress steps={steps} />
        <input type="hidden" name="revision" value={latestRevision} />
        <Step steps={steps} index={0} title={latestRevision ? 'Revise delivery quote' : 'Create delivery quote'} disabled={pending}>
          <div className="checkout-field-pair">
            <Field label="Delivery fee (NPR)" required hint="Use 0 for free delivery."><input name="fee" type="number" inputMode="numeric" min="0" max="2147483647" step="1" required value={terms.fee} onChange={update} /></Field>
            <Field label="Delivery method" required>
              <select name="method" value={terms.method} onChange={update} required>
                {Object.entries(deliveryMethods).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </div>
        </Step>
        <Step steps={steps} index={1} title="Timing and handoff" disabled={pending}>
          <div className="checkout-field-pair">
            <Field label="Estimated delivery time" required><input name="timeframe" required maxLength={120} placeholder="For example, 2–3 business days" value={terms.timeframe} onChange={update} /></Field>
            <Field label="Handoff" required>
              <select name="handoff" required value={terms.handoff} onChange={update}>
                <option value="">Choose pickup or doorstep</option>
                {Object.entries(deliveryHandoffs).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Delivery notes" optional><textarea name="notes" rows={3} maxLength={500} value={terms.notes} onChange={update} /></Field>
        </Step>
        {latestRevision > 0 && <p className="small">Saving a revision replaces the previous customer link.</p>}
        <StepActions steps={steps} pending={pending} submit={<button className="button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save quote and create link'}</button>} />
      </form>
    </div>
  );
}
