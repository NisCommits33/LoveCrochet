'use client';

import { useActionState, useEffect, useState } from 'react';
import { useActionToast } from '../toast';

const boxes = (formId) => [...document.querySelectorAll('input[type="checkbox"][name="selected"][form="' + formId + '"]')];

// The rows' checkboxes join this form through their form attribute, so the list itself stays server-rendered.
// actions: [{ value, label, confirm? }]. noun: [singular, plural].
export function BulkBar({ formId, action, actions, noun }) {
  const [result, submit, pending] = useActionState(action, {});
  const [count, setCount] = useState(0);
  const [total, setTotal] = useState(0);
  useActionToast(result, { success: result.message, isSuccess: (value) => Boolean(value.message) });

  useEffect(() => {
    const update = () => {
      const all = boxes(formId);
      setTotal(all.length);
      setCount(all.filter((box) => box.checked).length);
    };
    update();
    document.addEventListener('change', update);
    return () => document.removeEventListener('change', update);
  }, [formId]);

  useEffect(() => {
    if (!result.message) return;
    boxes(formId).forEach((box) => { box.checked = false; });
    setCount(0);
  }, [result, formId]);

  if (!total) return null;
  const label = count + ' ' + (count === 1 ? noun[0] : noun[1]) + ' selected';
  return (
    <form id={formId} className="studio-bulk" action={submit} onSubmit={(event) => {
      const choice = actions.find((item) => item.value === event.nativeEvent.submitter?.value);
      if (choice?.confirm && !window.confirm(choice.confirm.replace('{count}', label.replace(' selected', '')))) event.preventDefault();
    }}>
      <label className="studio-check">
        <input type="checkbox" checked={count > 0 && count === total} ref={(box) => { if (box) box.indeterminate = count > 0 && count < total; }}
          onChange={(event) => {
            boxes(formId).forEach((box) => { box.checked = event.target.checked; });
            setCount(event.target.checked ? total : 0);
          }} />
        <span>{count ? label : 'Select all on this page'}</span>
      </label>
      {count > 0 && <div className="studio-bulk-actions" role="group" aria-label={'Change the selected ' + noun[1]}>
        {actions.map((item) => (
          <button key={item.value} type="submit" name="bulk" value={item.value} disabled={pending}
            className={'button studio-secondary' + (item.confirm ? ' studio-danger' : '')}>{item.label}</button>
        ))}
      </div>}
      {pending && <p className="small" role="status">Updating…</p>}
    </form>
  );
}

export function SelectBox({ formId, value, label }) {
  return (
    <label className="studio-check studio-row-check">
      <input type="checkbox" name="selected" value={value} form={formId} />
      <span className="visually-hidden">Select {label}</span>
    </label>
  );
}
