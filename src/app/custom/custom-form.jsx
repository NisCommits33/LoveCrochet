'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { categories } from '../../lib/catalog.mjs';
import { requestCustomPiece } from './actions';
import { Field } from '../form-field';
import { Step, StepActions, StepProgress } from '../multi-step';
import { useSteps } from '../use-steps';
import { useActionToast } from '../toast';
import { useRequiredFields } from '../use-required-fields';

export function CustomForm({ product, initialRequestKey, preview }) {
  const [requestKey] = useState(initialRequestKey);
  const [result, submit, pending] = useActionState(requestCustomPiece, {});
  const [fields, setFields] = useState({ name: '', phone: '', email: '', category: product?.category ?? '', color: '', measurements: '', design: '' });
  const responseNotice = useRef(null);
  const steps = useSteps(['Your piece', 'Contact', 'Review']);
  const requiredFields = useRequiredFields({ onStep: steps.go });
  useActionToast(result, { success: 'Request sent', isSuccess: (value) => Boolean(value.reference) });
  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  }
  useEffect(() => {
    if (result.reference || result.error) responseNotice.current?.focus();
  }, [result]);

  if (result.reference) {
    return (
      <section className="cart-summary checkout-confirmation" aria-labelledby="custom-confirmation">
        <h2 id="custom-confirmation" ref={responseNotice} tabIndex={-1}>{result.preview ? 'Preview request complete' : 'Custom request received'}</h2>
        <p>Request reference <strong>{result.reference}</strong></p>
        <p>{result.preview ? 'Your sample details and photo were not saved.' : 'Keep this reference. The studio will review your idea and contact you to discuss the details.'}</p>
        <Link className="text-link" href="/products">Back to the collection <ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    );
  }

  return (
    <form className="checkout-form custom-request-form form-steps" action={submit} ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields}>
      <StepProgress steps={steps} />
      {preview && <p className="checkout-notice">Store preview. Use sample contact details and a sample photo.</p>}
      <input type="hidden" name="requestKey" value={requestKey} />
      {product && <>
        <input type="hidden" name="product" value={product.slug} />
        <input type="hidden" name="category" value={product.category} />
      </>}
      <Step steps={steps} index={0} title="Your piece" disabled={pending}>
        {!product && <Field label="Collection" required>
          <select name="category" required value={fields.category} onChange={update}>
            <option value="">Choose a collection</option>
            {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </Field>}
        <div className="checkout-field-pair">
          <Field label="Preferred colors" optional><input name="color" maxLength={120} value={fields.color} onChange={update} /></Field>
          <Field label="Size or measurements" optional><input name="measurements" maxLength={240} value={fields.measurements} onChange={update} /></Field>
        </div>
        <Field label="Describe your design" required hint="Mention style, yarn, colors and occasion." counter={{ value: fields.design, max: 2000 }}><textarea name="design" rows={5} required maxLength={2000} value={fields.design} onChange={update} /></Field>
        <Field label="Reference photo" optional hint="JPG, PNG or WebP up to 512 KB. Only staff can see it."><input id="custom-photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></Field>
      </Step>
      <Step steps={steps} index={1} title="Contact details" disabled={pending}>
        <div className="checkout-field-pair">
          <Field label="Full name" required><input name="name" autoComplete="name" required maxLength={120} value={fields.name} onChange={update} /></Field>
          <Field label="Phone" required hint="The studio calls or messages you about your idea."><input name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={32} value={fields.phone} onChange={update} /></Field>
        </div>
        <Field label="Email" optional><input name="email" type="email" autoComplete="email" maxLength={254} value={fields.email} onChange={update} /></Field>
      </Step>
      <Step steps={steps} index={2} title="Review and send" disabled={pending}>
        <dl className="step-recap">
          <div><dt>Collection</dt><dd>{categories.find((item) => item.id === (product?.category ?? fields.category))?.name ?? ''}</dd></div>
          {fields.color && <div><dt>Colors</dt><dd>{fields.color}</dd></div>}
          {fields.measurements && <div><dt>Size</dt><dd>{fields.measurements}</dd></div>}
          <div><dt>Design</dt><dd>{fields.design.length > 140 ? fields.design.slice(0, 140) + '…' : fields.design}</dd></div>
          <div><dt>Name</dt><dd>{fields.name}</dd></div>
          <div><dt>Phone</dt><dd>{fields.phone}</dd></div>
        </dl>
        <p className="small">The studio replies with a price and timing before you pay anything. The 50% deposit is refundable until work starts. See <Link href="/help#returns">returns and refunds</Link>.</p>
      </Step>
      <StepActions steps={steps} pending={pending} submit={
        <button className="button" disabled={pending} type="submit">
          {pending ? 'Sending request…' : 'Send custom request'} <ArrowRight aria-hidden="true" size={16} />
        </button>
      } />
    </form>
  );
}
