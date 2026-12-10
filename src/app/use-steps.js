'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from './toast';
import { validateWithin } from './use-required-fields';

// Step state for a multi-step form. All steps stay in the DOM (inactive ones are hidden),
// so every value is still submitted with the form.
export function useSteps(titles, { reachedAll = false } = {}) {
  const toast = useToast();
  const formRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [reached, setReached] = useState(reachedAll ? titles.length - 1 : 0);
  const mounted = useRef(false);
  const last = titles.length - 1;

  const go = useCallback((target) => {
    const clamped = Math.max(0, Math.min(last, target));
    setIndex(clamped);
    setReached((current) => Math.max(current, clamped));
  }, [last]);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    formRef.current?.querySelector('[data-step="' + index + '"] [data-step-heading]')?.focus();
  }, [index]);

  const next = useCallback(() => {
    const root = formRef.current?.querySelector('[data-step="' + index + '"]');
    if (!root || validateWithin(root, toast).length > 0) return false;
    go(index + 1);
    return true;
  }, [go, index, toast]);

  const onKeyDown = useCallback((event) => {
    const target = event.target;
    if (event.key !== 'Enter' || index === last || target.tagName !== 'INPUT') return;
    if (['submit', 'button', 'checkbox', 'radio', 'file'].includes(target.type)) return;
    event.preventDefault();
    next();
  }, [index, last, next]);

  return {
    titles, index, reached, isFirst: index === 0, isLast: index === last,
    formRef, go, next, back: () => go(index - 1), onKeyDown,
  };
}
