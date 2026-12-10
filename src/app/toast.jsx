'use client';

import Link from 'next/link';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);
const icons = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info };
const maxToasts = 3;

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const show = useCallback((tone, message, options = {}) => {
    const id = nextId.current++;
    setToasts((current) => [
      ...current.filter((toast) => !(toast.tone === tone && toast.message === message)),
      { id, tone, message, action: options.action },
    ].slice(-maxToasts));
  }, []);
  const api = useMemo(() => ({
    success: (message, options) => show('success', message, options),
    error: (message, options) => show('error', message, options),
    warning: (message, options) => show('warning', message, options),
    info: (message, options) => show('info', message, options),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region">
        <div className="toast-stack" aria-live="polite" aria-atomic="false">
          {toasts.filter((toast) => toast.tone !== 'error').map((toast) => <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />)}
        </div>
        <div className="toast-stack" role="alert" aria-atomic="false">
          {toasts.filter((toast) => toast.tone === 'error').map((toast) => <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />)}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }) {
  const { id, tone, message, action } = toast;
  const duration = action || tone === 'error' ? 6000 : 4000;
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const remaining = useRef(duration);
  const startedAt = useRef(0);
  const Icon = icons[tone];

  const close = useCallback(() => {
    setLeaving(true);
    setTimeout(() => onDismiss(id), 180);
  }, [id, onDismiss]);

  useEffect(() => {
    if (paused || leaving) return;
    startedAt.current = Date.now();
    const timer = setTimeout(close, remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    };
  }, [paused, leaving, close]);

  return (
    <div
      className={'toast toast-' + tone}
      data-paused={paused}
      data-leaving={leaving}
      style={{ '--toast-duration': duration + 'ms' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="toast-badge"><Icon size={20} strokeWidth={2} aria-hidden="true" /></span>
      <p className="toast-message">{message}</p>
      {action?.href && <Link className="toast-action" href={action.href} onClick={close}>{action.label}</Link>}
      {action?.onClick && <button className="toast-action" type="button" onClick={() => { action.onClick(); close(); }}>{action.label}</button>}
      <button className="toast-close" type="button" aria-label="Dismiss notification" onClick={close}>
        <X size={16} aria-hidden="true" />
      </button>
      <span className="toast-progress" aria-hidden="true" />
    </div>
  );
}

// Toasts an action result once per change: an error, or a success when isSuccess(result) is true.
export function useActionToast(result, { success, isSuccess } = {}) {
  const toast = useToast();
  useEffect(() => {
    if (!result) return;
    if (result.error) toast.error(result.error);
    else if (success && isSuccess?.(result)) toast.success(success);
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps
}
