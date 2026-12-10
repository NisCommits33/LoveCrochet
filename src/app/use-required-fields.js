'use client';

import { useToast } from './toast';
import { fieldLabel, fieldProblem, summaryMessage } from '../lib/required-fields.mjs';

const controls = ['INPUT', 'SELECT', 'TEXTAREA'];

function labelFor(field) {
  const label = field.labels?.[0] ?? field.closest('label');
  if (!label) return fieldLabel('', field.name || 'This field');
  const copy = label.cloneNode(true);
  copy.querySelectorAll('input,select,textarea,button,.visually-hidden,.field-mark,.field-optional').forEach((node) => node.remove());
  return fieldLabel(copy.textContent, field.name || 'This field');
}

function markInvalid(field) {
  field.setAttribute('aria-invalid', 'true');
}

function clearInvalid(field) {
  field.removeAttribute('aria-invalid');
}

function problem(field) {
  return fieldProblem(labelFor(field), { valueMissing: field.validity.valueMissing, message: field.validationMessage });
}

// Marks and reports the invalid fields inside one container. Returns them; the first one is focused.
export function validateWithin(root, toast) {
  const invalid = [...root.querySelectorAll(':invalid')].filter((node) => controls.includes(node.tagName));
  if (invalid.length === 0) return invalid;
  invalid.forEach((field) => markInvalid(field));
  toast.error(summaryMessage(invalid.map(labelFor)));
  invalid[0].focus();
  return invalid;
}

// Replaces the browser's validation bubbles with a toast and an error border.
// Pass onStep(index) for multi-step forms so a problem on an earlier step brings that step back.
export function useRequiredFields({ onStep } = {}) {
  const toast = useToast();
  return {
    noValidate: true,
    onSubmit(event) {
      const form = event.currentTarget;
      if (event.nativeEvent.submitter?.dataset.skipValidation) return;
      if (form.checkValidity()) return;
      event.preventDefault();
      const invalid = [...form.querySelectorAll(':invalid')].filter((node) => controls.includes(node.tagName));
      invalid.forEach((field) => markInvalid(field));
      toast.error(summaryMessage(invalid.map(labelFor)));
      const step = invalid[0]?.closest('[data-step]');
      if (step && onStep) {
        onStep(Number(step.dataset.step));
        requestAnimationFrame(() => requestAnimationFrame(() => invalid[0].focus()));
      } else {
        invalid[0]?.focus();
      }
    },
    onBlur(event) {
      const field = event.target;
      if (!controls.includes(field.tagName) || field.type === 'file' || field.readOnly) return;
      if (field.checkValidity()) return clearInvalid(field);
      if (!field.value && !field.required) return;
      markInvalid(field);
      const next = event.relatedTarget;
      if (!next?.matches?.('button[type="submit"], a, [data-step-action]')) toast.error(problem(field));
    },
    onInput(event) {
      const field = event.target;
      if (field.getAttribute('aria-invalid') && field.checkValidity()) clearInvalid(field);
    },
  };
}
