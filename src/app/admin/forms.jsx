'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Plus } from 'lucide-react';
import { Field } from '../form-field';
import { Step, StepActions, StepProgress } from '../multi-step';
import { useSteps } from '../use-steps';
import { categories } from '../../lib/catalog.mjs';
import { signIn } from './actions';
import { useToast } from '../toast';
import { prepareImage } from '../prepare-image';
import { useActionToast } from '../toast';
import { useRequiredFields } from '../use-required-fields';

const initialState = { error: '' };

function PasswordField() {
  const [visible, setVisible] = useState(false);
  return (
    <Field label="Password" required>
      <PasswordInput visible={visible} onToggle={() => setVisible(!visible)} />
    </Field>
  );
}

function PasswordInput({ visible, onToggle, ...props }) {
  return (
    <span className="password-input">
      <input {...props} name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" required />
      <button type="button" className="password-toggle" aria-pressed={visible} aria-label="Show password" onClick={onToggle}>
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </span>
  );
}

export function SignInForm({ destination }) {
  const [state, action, pending] = useActionState(signIn.bind(null, destination), initialState);
  const requiredFields = useRequiredFields();
  useActionToast(state);
  return (
    <form action={action} className="admin-form" {...requiredFields}>
      <Field label="Email" required><input name="email" type="email" autoComplete="username" required /></Field>
      <PasswordField />
      <button type="submit" className="button" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

const baseFields = {
  name: '', slug: '', category: '', description: '', material: '', care: '',
  coverUrl: '', coverAlt: '', customMin: '', customMax: '', makingHours: '', makingStory: '',
};

export function ProductForm({ product, save, story = false }) {
  const chosenPhoto = useRef(null);
  // React clears file inputs after each submit, so the prepared photo is kept here and added to every submit.
  const [state, action, pending] = useActionState(async (previous, formData) => {
    if (chosenPhoto.current) formData.set('photoFile', chosenPhoto.current);
    return save(previous, formData);
  }, initialState);
  const [fields, setFields] = useState(() => Object.fromEntries(
    Object.keys(baseFields).map((key) => [key, product?.[key] ?? baseFields[key]]),
  ));
  const [variants, setVariants] = useState(product?.variants ?? []);
  const [saleType, setSaleType] = useState(product && !product.variants?.length && product.customMin !== null ? 'custom' : 'ready');
  const nextId = useRef(0);
  const steps = useSteps(['Basics', 'Photo', 'Selling'], { reachedAll: Boolean(product) });
  const requiredFields = useRequiredFields({ onStep: steps.go });
  useActionToast(state);
  const toast = useToast();
  const [preview, setPreview] = useState(null);
  const photoInput = useRef(null);
  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) {
      chosenPhoto.current = null;
      return setPreview(null);
    }
    try {
      const prepared = await prepareImage(file);
      const transfer = new DataTransfer();
      transfer.items.add(prepared);
      photoInput.current.files = transfer.files;
      chosenPhoto.current = prepared;
      setPreview((current) => { if (current) URL.revokeObjectURL(current); return URL.createObjectURL(prepared); });
    } catch {
      photoInput.current.value = '';
      chosenPhoto.current = null;
      setPreview(null);
      toast.error('That photo could not be read. Choose a JPG, PNG or WebP image.');
    }
  }
  function clearPhoto() {
    photoInput.current.value = '';
    chosenPhoto.current = null;
    setPreview(null);
  }
  const slugEdited = useRef(Boolean(product));
  const onChange = ({ target: { name, value } }) => setFields((current) => {
    const next = { ...current, [name]: value };
    if (name === 'slug') slugEdited.current = true;
    if (name === 'name' && !slugEdited.current) next.slug = value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
    return next;
  });
  const updateVariant = (id, key, value) => setVariants((current) => current.map(
    (variant) => variant.id === id ? { ...variant, [key]: value } : variant,
  ));
  const input = (name, props = {}) => <input {...props} name={name} value={fields[name]} onChange={onChange} />;

  return (
    <form className="admin-form studio-product-form" action={action} ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields}>
      <StepProgress steps={steps} />
      <Step steps={steps} index={0} title="Basics">
      <fieldset className="admin-panel">
        <legend>Product details</legend>
        <div className="studio-field-grid">
          <Field label="Product name" required>{input('name', { required: true, maxLength: 120 })}</Field>
          <Field label="Product URL" required>{input('slug', { required: true, pattern: '[a-z0-9]+(-[a-z0-9]+)*', maxLength: 80, readOnly: Boolean(product) })}</Field>
        </div>
        {!product && <p className="small">The URL fills in from the name. Use lowercase letters, numbers and hyphens, for example ridge-hat.</p>}
        <Field label="Category" required>
          <select name="category" required value={fields.category} onChange={onChange}>
            <option value="">Choose a category</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </Field>
        <Field label="Description" optional counter={{ value: fields.description, max: 3000 }}><textarea name="description" value={fields.description} maxLength={3000} onChange={onChange} rows={4} /></Field>
        <div className="studio-field-grid">
          <Field label="Materials" optional hint="For example, 100% cotton yarn.">{input('material', { maxLength: 250 })}</Field>
          <Field label="Care instructions" optional>{input('care', { maxLength: 500 })}</Field>
        </div>
        {story && <>
          <Field label="Hours to make" optional hint="Shown on the product page, for example 14 hours of hand crochet.">{input('makingHours', { type: 'number', min: 1, max: 2000, inputMode: 'numeric' })}</Field>
          <Field label="How it was made" optional hint="A few sentences on the yarn, the stitches or the idea." counter={{ value: fields.makingStory, max: 1500 }}><textarea name="makingStory" value={fields.makingStory} maxLength={1500} onChange={onChange} rows={4} /></Field>
        </>}
      </fieldset>

      </Step>
      <Step steps={steps} index={1} title="Photo">
      <fieldset className="admin-panel">
        <legend>Photography</legend>
        <Field label="Photo from this device" optional hint="Choose a photo or take one with your camera. It is resized for the web before upload.">
          <input ref={photoInput} name="photoFile" type="file" accept="image/jpeg,image/png,image/webp,image/heic" onChange={choosePhoto} />
        </Field>
        {preview && <div className="photo-preview">
          <img src={preview} alt="Preview of the chosen photo" />
          <button type="button" className="text-button" onClick={clearPhoto}>Remove chosen photo</button>
        </div>}
        <Field label="Or photo URL" optional hint="Paste a link instead. A photo from this device takes priority.">{input('coverUrl', { inputMode: 'url', placeholder: 'https://…', maxLength: 2000 })}</Field>
        <Field label="Photo description" required={Boolean(preview || fields.coverUrl)} optional={!(preview || fields.coverUrl)} hint="Describe the photo for shoppers who cannot see it.">{input('coverAlt', { maxLength: 220, required: Boolean(preview || fields.coverUrl) })}</Field>
        {product?.coverUrl && <img className="admin-cover" src={product.coverUrl} alt={product.coverAlt} />}
      </fieldset>

      </Step>
      <Step steps={steps} index={2} title="How it is sold">
      <fieldset className="admin-panel">
        <legend>How is this product sold?</legend>
        <div className="sale-type">
          {[['ready', 'Ready to ship', 'Finished pieces in stock. Shoppers choose a color and size and add to bag.'],
            ['custom', 'Made to order', 'Crocheted on request. Shoppers send a request and the studio replies with a quote.']].map(([value, title, text]) => (
            <label key={value} className="sale-type-option">
              <input type="radio" name="saleType" value={value} checked={saleType === value} onChange={() => setSaleType(value)} />
              <span><strong>{title}</strong><span>{text}</span></span>
            </label>
          ))}
        </div>
      </fieldset>

      {saleType === 'ready' && <fieldset className="admin-panel">
        <legend>Ready-to-ship variants</legend>
        {variants.map((variant, index) => (
          <fieldset key={variant.id} className="admin-variant">
            <legend>Variant {index + 1}</legend>
            <div className="studio-field-grid studio-variant-fields">{[
              ['Color', 'variantColor', 'colorName'], ['Size', 'variantSize', 'size'],
              ['Price (NPR)', 'variantPrice', 'price', 1], ['Stock', 'variantStock', 'stock', 0],
            ].map(([label, name, key, minimum]) => (
              <Field key={name} label={label} required>
                <input name={name} value={variant[key]} required
                  type={minimum === undefined ? 'text' : 'number'} min={minimum}
                  inputMode={minimum === undefined ? undefined : 'numeric'}
                  maxLength={minimum === undefined ? 50 : undefined}
                  onChange={(event) => updateVariant(variant.id, key, event.target.value)} />
              </Field>
            ))}</div>
            <button type="button" className="text-button" onClick={() => setVariants((current) => current.filter(
              (entry) => entry.id !== variant.id,
            ))}>Remove variant <span className="visually-hidden">{index + 1}</span></button>
          </fieldset>
        ))}
        <button type="button" className="button studio-secondary" disabled={variants.length >= 30} onClick={() => {
          const id = 'new-' + nextId.current++;
          setVariants((current) => [...current, { id, colorName: '', size: '', price: '', stock: 0 }]);
        }}><Plus size={16} aria-hidden="true" /> Add variant</button>
      </fieldset>}

      {saleType === 'custom' && <fieldset className="admin-panel">
        <legend>Made-to-order price range</legend>
        <p className="small">Shoppers see this range before they send a request.</p>
        <div className="studio-field-grid">
          <Field label="Minimum price (NPR)" required>{input('customMin', { type: 'number', min: 1, required: true, inputMode: 'numeric' })}</Field>
          <Field label="Maximum price (NPR)" required>{input('customMax', { type: 'number', min: 1, required: true, inputMode: 'numeric' })}</Field>
        </div>
      </fieldset>}

      </Step>
      <div className="studio-form-actions">
        <StepActions steps={steps} pending={pending}
          extra={product?.status !== 'published' && !steps.isLast ? (
            <button className="button studio-secondary" type="submit" name="status" value="draft" data-skip-validation="true" disabled={pending}>Save draft</button>
          ) : null}
          submit={product?.status === 'published' ? <>
            <button className="button studio-secondary studio-unpublish" type="submit" name="status" value="draft" disabled={pending}>Save as draft and unpublish</button>
            <button className="button" type="submit" name="status" value="published" disabled={pending}>Save published product</button>
          </> : <>
            <button className="button studio-secondary" type="submit" name="status" value="draft" data-skip-validation="true" disabled={pending}>Save draft</button>
            <button className="button" type="submit" name="status" value="published" disabled={pending}>Publish product</button>
          </>} />
      </div>
      {pending && <p role="status">Saving product…</p>}
    </form>
  );
}
