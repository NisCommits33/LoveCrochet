'use client';

import { cloneElement, useId } from 'react';

// Visible label, required or optional marker, helper text and optional character counter around one control.
export function Field({ label, required = false, optional = false, hint, counter, className = '', children }) {
  const generated = useId();
  const id = children.props.id ?? generated;
  const hintId = id + '-hint';
  const control = cloneElement(children, { id, 'aria-describedby': hint || counter ? hintId : undefined });
  return (
    <div className={'field ' + className}>
      <label htmlFor={id} className="field-label">
        <span>{label}{required && <span className="field-mark" aria-hidden="true"> *</span>}</span>
        {optional && <span className="field-optional">Optional</span>}
      </label>
      {control}
      {(hint || counter) && (
        <p className="field-hint" id={hintId}>
          {hint && <span>{hint}</span>}
          {counter && <span className="field-counter" aria-hidden="true">{counter.value.length} / {counter.max}</span>}
        </p>
      )}
    </div>
  );
}
