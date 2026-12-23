'use client';

import { useActionState, useState } from 'react';
import { seasonMessageLength, seasonPickLimit, seasonPresets, seasonTitleLength } from '../../../lib/home-page.mjs';
import { Field } from '../../form-field';
import { useActionToast } from '../../toast';
import { saveHome } from './actions';

export function HomeForm({ settings, products }) {
  const [result, action, pending] = useActionState(saveHome, {});
  useActionToast(result, { success: 'Home page saved', isSuccess: (value) => Boolean(value.saved) });
  const [storySlug, setStorySlug] = useState(settings?.storySlug ?? '');
  const [enabled, setEnabled] = useState(settings?.season.enabled ?? false);
  const [title, setTitle] = useState(settings?.season.title ?? '');
  const [message, setMessage] = useState(settings?.season.message ?? '');
  // Pieces that were unpublished since the last save are dropped, so the form can still be saved.
  const [picks, setPicks] = useState(() => (settings?.season.slugs ?? []).filter((slug) => products.some((product) => product.slug === slug)));
  const full = picks.length >= seasonPickLimit;
  const togglePick = (slug) => setPicks((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]);

  return (
    <form className="checkout-form" action={action}>
      <fieldset disabled={pending}>
        <legend>The story of a piece</legend>
        <Field label="Piece" optional hint="Its photo, description, making story, making hours and colours appear on the home page. Choose none to hide the section.">
          <select name="storySlug" value={storySlug} onChange={(event) => setStorySlug(event.target.value)}>
            <option value="">None</option>
            {products.map((product) => <option key={product.slug} value={product.slug}>{product.name}</option>)}
          </select>
        </Field>
      </fieldset>

      <fieldset disabled={pending}>
        <legend>Seasonal section</legend>
        <label className="sale-type-option">
          <input type="checkbox" name="seasonEnabled" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
          <span><strong>Show the seasonal section</strong><span>It appears on the home page under the most loved pieces until you switch it off.</span></span>
        </label>
        <div className="season-presets" role="group" aria-label="Start from a season">
          <span>Start from:</span>
          {seasonPresets.map((preset) => (
            <button key={preset.id} type="button" className="text-button" onClick={() => { setTitle(preset.title); setMessage(preset.message); }}>
              {preset.title}
            </button>
          ))}
        </div>
        <Field label="Title" required={enabled} counter={{ value: title, max: seasonTitleLength }}>
          <input name="seasonTitle" maxLength={seasonTitleLength} required={enabled} value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Message" optional counter={{ value: message, max: seasonMessageLength }}>
          <textarea name="seasonMessage" rows={3} maxLength={seasonMessageLength} value={message} onChange={(event) => setMessage(event.target.value)} />
        </Field>
        <fieldset className="season-picks">
          <legend>Pieces to show <span className="field-optional">{picks.length} of {seasonPickLimit}</span></legend>
          {products.length === 0 && <p className="small">Publish a piece first.</p>}
          {products.map((product) => {
            const checked = picks.includes(product.slug);
            return (
              <label key={product.slug} className="check-row">
                <input type="checkbox" name="seasonSlugs" value={product.slug} checked={checked} disabled={!checked && full} onChange={() => togglePick(product.slug)} />
                {product.name}
              </label>
            );
          })}
        </fieldset>
      </fieldset>
      {result.error && <p className="newsletter-error" role="alert">{result.error}</p>}
      <button className="button" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save home page'}</button>
    </form>
  );
}
