'use client';

import { useActionState, useState } from 'react';
import { PrivateQuoteLink } from '../private-quote-link';
import { saveCustomQuote } from './actions';
import { useActionToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { Field } from '../../form-field';
import { Step, StepActions, StepProgress } from '../../multi-step';
import { useSteps } from '../../use-steps';

export function CustomQuoteForm({ request, quote, minDate }) {
  const [result, action, pending] = useActionState(async (previous, form) => {
    const next = await saveCustomQuote(request, form);
    return next.error ? { ...previous, error: next.error } : next;
  }, {});
  const steps = useSteps(['Price and date', 'Terms']);
  const requiredFields = useRequiredFields({ onStep: steps.go });
  useActionToast(result, { success: 'Custom quote saved', isSuccess: (value) => value.revision !== undefined });
  const [details, setDetails] = useState({
    price: quote?.price ?? '', completion: quote?.completion_date ?? '', terms: quote?.terms ?? '',
  });
  const revision = Math.max(quote?.revision ?? 0, result.revision ?? 0);
  const change = ({ target }) => setDetails((current) => ({ ...current, [target.name]: target.value }));
  return (
    <div className="delivery-offer-editor">
      <PrivateQuoteLink path={revision === result.revision ? result.path : undefined} />
      <form className="checkout-form" action={action} ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields}>
        <StepProgress steps={steps} />
        <input type="hidden" name="revision" value={revision} />
        <Step steps={steps} index={0} title={revision ? 'Revise custom quote' : 'Create custom quote'} disabled={pending}>
          <div className="checkout-field-pair">
            <Field label="Quoted price (NPR)" required><input name="price" type="number" inputMode="numeric" min="1" max="2147483647" step="1" required value={details.price} onChange={change} /></Field>
            <Field label="Estimated completion date" required><input name="completion" type="date" min={minDate} required value={details.completion} onChange={change} /></Field>
          </div>
        </Step>
        <Step steps={steps} index={1} title="Design and terms" disabled={pending}>
          <Field label="Design and terms" required hint="Shown to the shopper with the quote." counter={{ value: details.terms, max: 1500 }}><textarea name="terms" rows={4} required maxLength={1500} value={details.terms} onChange={change} /></Field>
        </Step>
        {revision > 0 && <p className="small">A revision replaces the previous link. Earlier approvals stay in the quote history.</p>}
        <StepActions steps={steps} pending={pending} submit={<button className="button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save quote and create link'}</button>} />
      </form>
    </div>
  );
}
