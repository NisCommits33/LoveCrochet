'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Circle, ImagePlus, Minus, Plus, X } from 'lucide-react';
import { categories } from '../../../lib/catalog.mjs';
import { addTag, buildRows, categoryDefaults, publishChecklist, rowKey, rowsFromVariants, slugFromName } from '../../../lib/product-editor.mjs';
import { Field } from '../../form-field';
import { prepareImage } from '../../prepare-image';
import { ProductCard } from '../../product-card';
import { useActionToast, useToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';

const fieldNames = ['name', 'slug', 'category', 'description', 'material', 'care', 'coverUrl', 'coverAlt', 'leadDays', 'makingHours', 'makingStory'];
const defaultsKey = 'lovecrochet-studio-defaults';
const text = (value) => (value === null || value === undefined ? '' : String(value));

function savedDefaults(category) {
  try {
    return { ...categoryDefaults[category], ...JSON.parse(window.localStorage.getItem(defaultsKey) ?? '{}')[category] };
  } catch {
    return categoryDefaults[category];
  }
}

function TagInput({ label, tags, onAdd, onRemove, suggestions = [], placeholder, hint }) {
  const [draft, setDraft] = useState('');
  const id = label.toLowerCase().replace(/\W+/g, '-') + '-tags';
  const commit = () => {
    if (draft.trim()) onAdd([draft]);
    setDraft('');
  };
  const open = suggestions.filter((item) => !tags.some((tag) => tag.toLowerCase() === item.toLowerCase()));
  return (
    <div className="field tag-field">
      <label className="field-label" htmlFor={id}><span>{label}</span></label>
      <div className="tag-box">
        {tags.map((tag) => (
          <span className="tag" key={tag}>{tag}
            <button type="button" aria-label={'Remove ' + tag} onClick={() => onRemove(tag)}><X size={14} aria-hidden="true" /></button>
          </span>
        ))}
        <input id={id} value={draft} placeholder={tags.length ? 'Add another' : placeholder} maxLength={50} enterKeyHint="done"
          aria-describedby={id + '-hint'}
          onChange={(event) => {
            const value = event.target.value;
            if (value.includes(',')) {
              // A pasted list is added in one go, so no name is lost.
              onAdd(value.split(',').slice(0, -1).filter((part) => part.trim()));
              setDraft(value.split(',').pop());
            } else setDraft(value);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') { event.preventDefault(); commit(); }
            if (event.key === 'Backspace' && !draft && tags.length) onRemove(tags[tags.length - 1]);
          }} />
      </div>
      <p className="field-hint" id={id + '-hint'}>{hint}</p>
      {open.length > 0 && <div className="tag-suggestions" aria-label={'Suggested ' + label.toLowerCase()}>
        {open.map((item) => <button type="button" key={item} onClick={() => onAdd([item])}><Plus size={13} aria-hidden="true" /> {item}</button>)}
      </div>}
    </div>
  );
}

const maxExtras = 5;

// The extra photos under the main one: add several at once, reorder and remove.
function MorePhotos({ extras, setExtras, onChange }) {
  const input = useRef(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const room = maxExtras - extras.length;

  async function add(files) {
    const chosen = [...(files ?? [])].slice(0, room);
    if (files?.length > room) toast.info('Only ' + maxExtras + ' extra photos fit. The first ' + room + ' were added.');
    if (!chosen.length) return;
    setBusy(true);
    const added = [];
    for (const file of chosen) {
      try {
        const prepared = await prepareImage(file, { maxSide: 1400, maxBytes: 550 * 1024 });
        added.push({ key: crypto.randomUUID(), file: prepared, url: URL.createObjectURL(prepared) });
      } catch {
        toast.error('One photo could not be read. Choose a JPG, PNG, WebP or HEIC image.');
      }
    }
    setBusy(false);
    if (input.current) input.current.value = '';
    if (added.length) onChange(() => setExtras((current) => [...current, ...added].slice(0, maxExtras)));
  }
  function move(index, by) {
    onChange(() => setExtras((current) => {
      const next = [...current];
      [next[index], next[index + by]] = [next[index + by], next[index]];
      return next;
    }));
  }
  function remove(item) {
    if (item.file) URL.revokeObjectURL(item.url);
    onChange(() => setExtras((current) => current.filter((other) => other.key !== item.key)));
  }

  return (
    <div className="extra-photos">
      <h3>More photos <span className="field-optional">Optional, up to {maxExtras}</span></h3>
      <p className="field-hint">Show the back, a close-up of the stitches, or the piece being worn. Shoppers swipe through them after the main photo.</p>
      <ol className="extra-grid">
        {extras.map((item, index) => (
          <li key={item.key} className="extra-photo">
            <img src={item.url} alt={'Extra photo ' + (index + 1)} />
            <div className="extra-tools">
              <button type="button" aria-label={'Move photo ' + (index + 1) + ' earlier'} disabled={index === 0} onClick={() => move(index, -1)}><ChevronLeft size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={'Remove photo ' + (index + 1)} onClick={() => remove(item)}><X size={16} aria-hidden="true" /></button>
              <button type="button" aria-label={'Move photo ' + (index + 1) + ' later'} disabled={index === extras.length - 1} onClick={() => move(index, 1)}><ChevronRight size={16} aria-hidden="true" /></button>
            </div>
          </li>
        ))}
        {room > 0 && (
          <li>
            <label className="extra-add" aria-busy={busy}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files); }}>
              <ImagePlus size={22} aria-hidden="true" />
              <span>{busy ? 'Preparing…' : 'Add photos'}</span>
              <input ref={input} className="visually-hidden" type="file" accept="image/*" multiple disabled={busy} onChange={(event) => add(event.target.files)} />
            </label>
          </li>
        )}
      </ol>
    </div>
  );
}

// product: the saved product being edited. initial: values for a new product, such as a copy of another.
// gallery: the saved extra photos, or null when the shop cannot store them yet.
// madeToOrder: whether the shop can store made-to-order products yet (database update 013).
export function ProductEditor({ product, initial, save, story = false, gallery = null, madeToOrder = false }) {
  const start = product ?? initial ?? {};
  const toast = useToast();
  const chosenPhoto = useRef(null);
  const photoInput = useRef(null);
  const draftKey = 'lovecrochet-product-draft:' + (product?.slug ?? 'new');
  const startVariants = useMemo(() => rowsFromVariants(start.variants), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [fields, setFields] = useState(() => Object.fromEntries(fieldNames.map((name) => [name, text(start[name])])));
  const [saleType, setSaleType] = useState(start.madeToOrder || (start.name && !start.variants?.length && start.customMin != null) ? 'custom' : 'ready');
  const custom = saleType === 'custom';
  const [colors, setColors] = useState(startVariants.colors);
  const [sizes, setSizes] = useState(startVariants.sizes);
  const [excluded, setExcluded] = useState(startVariants.excluded);
  const [rows, setRows] = useState(startVariants.rows);
  const [preview, setPreview] = useState(null);
  const [restorable, setRestorable] = useState(null);
  const [dirty, setDirty] = useState(false);
  const slugEdited = useRef(Boolean(product));
  const [fill, setFill] = useState({ price: '', stock: '' });
  const [extras, setExtras] = useState(() => (gallery ?? []).map((photo) => ({ key: photo.id, id: photo.id, url: photo.url })));

  const [state, action, pending] = useActionState(async (previous, formData) => {
    if (chosenPhoto.current) formData.set('photoFile', chosenPhoto.current);
    if (gallery) {
      formData.set('galleryPresent', '1');
      for (const item of extras) {
        formData.append('galleryOrder', item.id ? 'keep:' + item.id : 'new');
        if (item.file) formData.append('galleryFile', item.file);
      }
    }
    // A photo needs a description for people who cannot see it. The name is a sensible start.
    if (!String(formData.get('coverAlt') ?? '').trim() && (chosenPhoto.current || fields.coverUrl)) formData.set('coverAlt', fields.name.trim());
    // Cleared first, because a successful save moves to another page. Put back if the save fails.
    const kept = window.localStorage.getItem(draftKey);
    window.localStorage.removeItem(draftKey);
    const result = await save(previous, formData);
    if (result?.error && kept) window.localStorage.setItem(draftKey, kept);
    return result;
  }, { error: '' });
  useActionToast(state);
  const requiredFields = useRequiredFields();

  const snapshot = { fields, saleType, colors, sizes, excluded, rows };
  const edit = (change) => { setDirty(true); change(); };

  // Unsaved changes are kept on this device, so a closed tab or a lost connection does not lose them.
  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(draftKey) ?? 'null');
      if (stored?.snapshot) setRestorable(stored);
    } catch { /* nothing to restore */ }
  }, [draftKey]);
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => {
      try { window.localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), snapshot })); } catch { /* storage is full or disabled */ }
    }, 500);
    const warn = (event) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => { clearTimeout(timer); window.removeEventListener('beforeunload', warn); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function restore() {
    const { snapshot: saved } = restorable;
    // Drafts saved by an older editor can lack newer fields, so every field starts from text.
    setFields(Object.fromEntries(fieldNames.map((name) => [name, text(saved.fields?.[name])])));
    setSaleType(saved.saleType === 'custom' && (madeToOrder || custom) ? 'custom' : 'ready');
    setColors(saved.colors ?? []); setSizes(saved.sizes ?? []); setExcluded(saved.excluded ?? []); setRows(saved.rows ?? []);
    setRestorable(null); setDirty(true);
    toast.info('Unsaved changes restored. Add any new photos again if you had chosen them.');
  }

  const onField = ({ target: { name, value } }) => edit(() => setFields((current) => {
    const next = { ...current, [name]: value };
    if (name === 'slug') slugEdited.current = true;
    if (name === 'name' && !slugEdited.current) next.slug = slugFromName(value);
    return next;
  }));

  function chooseCategory(category) {
    edit(() => {
      const defaults = category ? savedDefaults(category) : null;
      setFields((current) => ({
        ...current, category,
        material: current.material || defaults?.material || '',
        care: current.care || defaults?.care || '',
      }));
      if (defaults && !sizes.length) updateOptions(colors, defaults.sizes, excluded);
    });
  }

  function updateOptions(nextColors, nextSizes, nextExcluded) {
    setColors(nextColors); setSizes(nextSizes); setExcluded(nextExcluded);
    setRows((current) => buildRows(nextColors, nextSizes, current, nextExcluded));
  }

  const setRow = (id, key, value) => edit(() => setRows((current) => current.map((row) => (row.id === id ? { ...row, [key]: value } : row))));
  const applyToAll = (key) => {
    const value = fill[key].trim();
    if (!/^\d+$/.test(value)) return toast.error('Enter a whole number to apply to every option.');
    edit(() => setRows((current) => current.map((row) => ({ ...row, [key]: value }))));
    setFill((current) => ({ ...current, [key]: '' }));
  };

  async function choosePhoto(file) {
    if (!file) return;
    try {
      const prepared = await prepareImage(file);
      chosenPhoto.current = prepared;
      setPreview(URL.createObjectURL(prepared));
      setDirty(true);
    } catch {
      toast.error('That photo could not be read. Choose a JPG, PNG, WebP or HEIC image.');
    }
    if (photoInput.current) photoInput.current.value = '';
  }

  const photoUrl = preview ?? (fields.coverUrl || null);
  const checklist = publishChecklist({ ...fields, hasPhoto: Boolean(photoUrl), saleType, rows });
  const missing = checklist.filter((item) => !item.done);
  const cardProduct = {
    slug: fields.slug || 'preview', name: fields.name || 'Product name', category: fields.category || 'accessories',
    image: photoUrl ? { url: photoUrl, alt: '' } : null, color: 'var(--ds-surface-neutral)',
    madeToOrder: custom,
    variants: rows.filter((row) => Number(row.price) > 0).map((row) => ({ price: Number(row.price), stock: custom ? 1 : Number(row.stock) || 0 })),
  };
  const published = product?.status === 'published';

  return (
    <form className="product-editor" action={action} {...requiredFields}>
      {restorable && (
        <div className="checkout-notice editor-restore" role="status">
          <p>You have unsaved changes from {new Date(restorable.at).toLocaleString('en-NP', { dateStyle: 'medium', timeStyle: 'short' })}.</p>
          <div>
            <button type="button" className="text-button" onClick={restore}>Restore them</button>
            <button type="button" className="text-button" onClick={() => { window.localStorage.removeItem(draftKey); setRestorable(null); }}>Discard</button>
          </div>
        </div>
      )}
      <div className="editor-main">
        <section className="admin-panel editor-section" aria-labelledby="editor-photo">
          <h2 id="editor-photo">Photo</h2>
          <label className={'photo-drop' + (photoUrl ? ' has-photo' : '')}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); choosePhoto(event.dataTransfer.files?.[0]); }}>
            {photoUrl ? <img src={photoUrl} alt="Chosen product photo" /> : <span className="photo-drop-empty"><Camera size={28} aria-hidden="true" /><strong>Take or choose a photo</strong><span>Or drag one here. It is resized for the web before upload.</span></span>}
            <input ref={photoInput} className="visually-hidden" type="file" accept="image/*" onChange={(event) => choosePhoto(event.target.files?.[0])} />
          </label>
          {photoUrl && <div className="photo-actions">
            <button type="button" className="text-button" onClick={() => photoInput.current?.click()}>Change photo</button>
            {preview && <button type="button" className="text-button" onClick={() => { chosenPhoto.current = null; setPreview(null); }}>Undo new photo</button>}
          </div>}
          {gallery && <MorePhotos extras={extras} setExtras={setExtras} onChange={edit} />}
        </section>

        <section className="admin-panel editor-section" aria-labelledby="editor-details">
          <h2 id="editor-details">Details</h2>
          <Field label="Name" required><input name="name" required maxLength={120} value={fields.name} onChange={onField} autoComplete="off" /></Field>
          <Field label="Category" required hint="Choosing one fills in suggested sizes, materials and care.">
            <select name="category" required value={fields.category} onChange={(event) => chooseCategory(event.target.value)}>
              <option value="">Choose a category</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </Field>
          <Field label="Description" counter={{ value: fields.description, max: 3000 }} hint="Start with one short line. Leave a blank line between paragraphs, start a line with - for a bullet, and put **two stars** around words to make them bold.">
            <textarea name="description" rows={8} maxLength={3000} value={fields.description} onChange={onField} />
          </Field>
          <div className="studio-field-grid">
            <Field label="Materials" optional>{<input name="material" maxLength={250} value={fields.material} onChange={onField} />}</Field>
            <Field label="Care" optional>{<input name="care" maxLength={500} value={fields.care} onChange={onField} />}</Field>
          </div>
        </section>

        <section className="admin-panel editor-section" aria-labelledby="editor-selling">
          <h2 id="editor-selling">{custom ? 'Price and making time' : 'Price and stock'}</h2>
          <div className="sale-type">
            {[['ready', 'Ready to ship', 'Finished pieces in stock.'], ['custom', 'Made to order', 'You make it after someone orders. No stock to count.']].map(([value, title, note]) => {
              const unavailable = value === 'custom' && !madeToOrder && !custom;
              return (
                <label key={value} className="sale-type-option">
                  <input type="radio" name="saleType" value={value} checked={saleType === value} disabled={unavailable} onChange={() => edit(() => setSaleType(value))} />
                  <span><strong>{title}</strong><span>{unavailable ? 'Available after database update 013.' : note}</span></span>
                </label>
              );
            })}
          </div>
          {custom && (
            <Field label="Days to make" optional hint="Shown to shoppers as “Made for you in about … days”.">
              <input name="leadDays" type="number" min={1} max={180} inputMode="numeric" value={fields.leadDays} onChange={onField} />
            </Field>
          )}
          <>
            <TagInput label="Colours" tags={colors} placeholder="Type a colour, then press Enter" hint="For example Rose, Oat. Separate several with commas."
              onAdd={(values) => edit(() => updateOptions(values.reduce((list, value) => addTag(list, value), colors), sizes, excluded))}
              onRemove={(tag) => edit(() => updateOptions(colors.filter((item) => item !== tag), sizes, excluded))} />
            <TagInput label="Sizes" tags={sizes} placeholder="Type a size, then press Enter" hint="Every colour is offered in every size. Remove any you don't make below."
              suggestions={fields.category ? savedDefaults(fields.category).sizes : []}
              onAdd={(values) => edit(() => updateOptions(colors, values.reduce((list, value) => addTag(list, value), sizes), excluded))}
              onRemove={(tag) => edit(() => updateOptions(colors, sizes.filter((item) => item !== tag), excluded))} />
            {rows.length === 0 && <p className="editor-price-empty">Add at least one colour and one size above, and a price box appears for each option.</p>}
            {rows.length > 0 && <>
              <div className="fill-row">
                {[['price', 'Same price for all (NPR)'], ...(custom ? [] : [['stock', 'Same stock for all']])].map(([key, label]) => (
                  <div className="fill-field" key={key}>
                    <label htmlFor={'fill-' + key}>{label}</label>
                    <span><input id={'fill-' + key} type="number" min={key === 'price' ? 1 : 0} inputMode="numeric" value={fill[key]}
                      onChange={(event) => setFill((current) => ({ ...current, [key]: event.target.value }))}
                      onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyToAll(key); } }} />
                    <button type="button" className="button studio-secondary" onClick={() => applyToAll(key)}>Apply</button></span>
                  </div>
                ))}
              </div>
              <table className="option-table">
                <thead><tr><th scope="col">Option</th><th scope="col">Price (NPR)</th>{!custom && <th scope="col">Stock</th>}<th scope="col"><span className="visually-hidden">Remove</span></th></tr></thead>
                <tbody>{rows.map((row) => {
                  const label = row.colorName + ' · ' + row.size;
                  return (
                    <tr key={row.id}>
                      <th scope="row">{label}
                        <input type="hidden" name="variantColor" value={row.colorName} /><input type="hidden" name="variantSize" value={row.size} />
                      </th>
                      <td data-label="Price (NPR)"><input name="variantPrice" type="number" min={1} inputMode="numeric" required aria-label={'Price for ' + label} value={row.price} onChange={(event) => setRow(row.id, 'price', event.target.value)} /></td>
                      {custom ? <td hidden><input type="hidden" name="variantStock" value="0" /></td> : <td data-label="Stock"><span className="stock-step">
                        <button type="button" aria-label={'One less ' + label} disabled={!(Number(row.stock) > 0)} onClick={() => setRow(row.id, 'stock', String(Math.max(0, (Number(row.stock) || 0) - 1)))}><Minus size={14} aria-hidden="true" /></button>
                        <input name="variantStock" type="number" min={0} inputMode="numeric" required aria-label={'Stock for ' + label} value={row.stock} onChange={(event) => setRow(row.id, 'stock', event.target.value)} />
                        <button type="button" aria-label={'One more ' + label} onClick={() => setRow(row.id, 'stock', String((Number(row.stock) || 0) + 1))}><Plus size={14} aria-hidden="true" /></button>
                      </span></td>}
                      <td><button type="button" className="option-remove" aria-label={'Remove ' + label} onClick={() => edit(() => updateOptions(colors, sizes, [...excluded, rowKey(row.colorName, row.size)]))}><X size={16} aria-hidden="true" /></button></td>
                    </tr>
                  );
                })}</tbody>
              </table>
              {excluded.length > 0 && <button type="button" className="text-button" onClick={() => edit(() => updateOptions(colors, sizes, []))}>Bring back removed options</button>}
            </>}
            {fields.category && (sizes.length > 0 || fields.material || fields.care) && (
              <button type="button" className="text-button editor-defaults" onClick={() => {
                try {
                  const all = JSON.parse(window.localStorage.getItem(defaultsKey) ?? '{}');
                  all[fields.category] = { sizes, material: fields.material, care: fields.care };
                  window.localStorage.setItem(defaultsKey, JSON.stringify(all));
                  toast.success('Saved as the starting point for ' + categories.find((item) => item.id === fields.category).name + ' on this device');
                } catch { toast.error('This browser could not save the defaults.'); }
              }}>Use these sizes, materials and care for new {categories.find((item) => item.id === fields.category)?.name.toLowerCase()}</button>
            )}
          </>
        </section>

        <details className="admin-panel editor-section editor-more" onInvalidCapture={(event) => { event.currentTarget.open = true; }}>
          <summary>More options</summary>
          <Field label="Web address" hint={product ? 'Fixed once a product is saved, so links keep working.' : 'Filled in from the name. Lowercase letters, numbers and hyphens.'}>
            <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} readOnly={Boolean(product)} value={fields.slug} onChange={onField} />
          </Field>
          <Field label="Photo description" optional hint="Read aloud to shoppers who cannot see the photo. The name is used if left empty.">
            <input name="coverAlt" maxLength={220} value={fields.coverAlt} onChange={onField} />
          </Field>
          <Field label="Or use a photo link" optional hint="A photo from this device takes priority.">
            <input name="coverUrl" inputMode="url" placeholder="https://…" maxLength={2000} value={fields.coverUrl} onChange={onField} />
          </Field>
          {story && <>
            <Field label="Hours to make" optional hint="Shown on the product page.">
              <input name="makingHours" type="number" min={1} max={2000} inputMode="numeric" value={fields.makingHours} onChange={onField} />
            </Field>
            <Field label="How it was made" optional counter={{ value: fields.makingStory, max: 1500 }}>
              <textarea name="makingStory" rows={3} maxLength={1500} value={fields.makingStory} onChange={onField} />
            </Field>
          </>}
        </details>
      </div>

      <aside className="editor-side" aria-label="Preview and checklist">
        <div className="admin-panel editor-preview">
          <h2>Shop preview</h2>
          <ProductCard product={cardProduct} preview />
        </div>
        <div className="admin-panel">
          <h2>Ready to publish</h2>
          <ul className="editor-checklist">
            {checklist.map((item) => (
              <li key={item.id} data-done={item.done}>{item.done ? <Check size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}{item.label}<span className="visually-hidden">{item.done ? ', done' : ', still needed'}</span></li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="studio-form-actions editor-actions">
        <p className="small" aria-live="polite">{missing.length ? 'To publish, add: ' + missing.map((item) => item.label.toLowerCase()).join(', ') : published ? 'Changes go live when you save.' : 'Ready to publish.'}</p>
        <div className="editor-buttons">
          {published ? <>
            <button className="button studio-secondary" type="submit" name="status" value="draft" disabled={pending}>Unpublish</button>
            <button className="button" type="submit" name="status" value="published" disabled={pending || missing.length > 0}>{pending ? 'Saving…' : 'Save changes'}</button>
          </> : <>
            <button className="button studio-secondary" type="submit" name="status" value="draft" data-skip-validation="true" disabled={pending}>Save draft</button>
            <button className="button" type="submit" name="status" value="published" disabled={pending || missing.length > 0}>{pending ? 'Saving…' : 'Publish'}</button>
          </>}
        </div>
      </div>
    </form>
  );
}
