'use client';

import { ArrowLeft, ArrowRight, Check } from 'lucide-react';

export function StepProgress({ steps }) {
  const { titles, index, reached, go } = steps;
  return (
    <nav className="step-progress-wrap" aria-label="Form progress">
      <ol className="step-progress">
        {titles.map((title, position) => {
          const state = position === index ? 'current' : position < index || position <= reached ? 'done' : 'todo';
          const content = <>
            <span className="step-dot" aria-hidden="true">{state === 'done' && position < index ? <Check size={14} strokeWidth={3} /> : position + 1}</span>
            <span className="step-name">{title}</span>
          </>;
          return (
            <li key={title} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              {state === 'done' ? <button type="button" className="step-link" data-step-action onClick={() => go(position)}>{content}</button>
                : <span className="step-link">{content}</span>}
            </li>
          );
        })}
      </ol>
      <p className="visually-hidden" role="status" aria-live="polite">Step {index + 1} of {titles.length}: {titles[index]}</p>
    </nav>
  );
}

export function Step({ steps, index, title, hideTitle = false, disabled = false, children }) {
  return (
    <fieldset className="step" data-step={index} hidden={steps.index !== index} disabled={disabled}>
      <legend>
        <span className={hideTitle ? 'visually-hidden' : 'step-title'} tabIndex={-1} data-step-heading>{title ?? steps.titles[index]}</span>
      </legend>
      {children}
    </fieldset>
  );
}

// Back and Next, with the form's own submit button(s) on the last step. extra renders on every step.
// The key keeps Next a separate element. Without it React turns the pressed button into the submit button,
// and the same press submits the form before the last step is seen.
export function StepActions({ steps, submit, extra, pending = false }) {
  return (
    <div className="step-actions">
      {!steps.isFirst && (
        <button type="button" className="button studio-secondary" data-step-action disabled={pending} onClick={steps.back}>
          <ArrowLeft size={16} aria-hidden="true" /> Back
        </button>
      )}
      {extra}
      {steps.isLast ? submit : (
        <button key="next" type="button" className="button step-next" data-step-action onClick={steps.next}>
          Next <ArrowRight size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
