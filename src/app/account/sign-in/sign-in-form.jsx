'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient } from '../../../utils/supabase/client';
import { Field } from '../../form-field';
import { useToast } from '../../toast';
import { useRequiredFields } from '../../use-required-fields';
import { Step, StepActions, StepProgress } from '../../multi-step';
import { useSteps } from '../../use-steps';

export function CustomerSignIn({ next }) {
  const router = useRouter();
  const toast = useToast();
  const steps = useSteps(['Your details', 'Password']);
  const requiredFields = useRequiredFields({ onStep: steps.go });
  const [mode, setMode] = useState('signin');
  const [pending, setPending] = useState(false);
  const callback = () => window.location.origin + '/auth/callback?next=' + encodeURIComponent(next);

  async function google() {
    setPending(true);
    const { error } = await createClient().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callback() } });
    if (error) {
      setPending(false);
      toast.error('Google sign-in is not available right now. Try email instead.');
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email')).trim();
    const password = String(form.get('password'));
    setPending(true);
    const supabase = createClient();
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setPending(false);
      if (error) return toast.error('Sign-in failed. Check your email and password.');
      router.push(next);
      router.refresh();
    } else {
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: callback(), data: { full_name: String(form.get('name')).trim() } },
      });
      setPending(false);
      if (error) return toast.error(error.message.length < 120 ? error.message : 'We could not create the account.');
      if (data.session) {
        router.push(next);
        router.refresh();
      } else {
        toast.success('Check your email to confirm your account.');
        setMode('signin');
      }
    }
  }

  return (
    <div className="account-form">
      <button type="button" className="button google-button" onClick={google} disabled={pending}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
        Continue with Google
      </button>
      <p className="account-divider"><span>or use email</span></p>
      <div className="account-tabs" role="tablist" aria-label="Account options">
        {[['signin', 'Sign in'], ['signup', 'Create account']].map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={mode === value} className="account-tab" onClick={() => { setMode(value); steps.go(0); }}>{label}</button>
        ))}
      </div>
      {mode === 'signin' ? (
        <form className="admin-form" {...requiredFields} onSubmit={(event) => { requiredFields.onSubmit(event); if (!event.defaultPrevented) submit(event); }}>
          <Field label="Email" required><input name="email" type="email" autoComplete="email" required /></Field>
          <Field label="Password" required><input name="password" type="password" autoComplete="current-password" required /></Field>
          <p className="small forgot-link"><Link href="/account/forgot-password">Forgot your password?</Link></p>
          <button type="submit" className="button" disabled={pending}>{pending ? 'Please wait…' : 'Sign in'}</button>
        </form>
      ) : (
        <form className="admin-form" ref={steps.formRef} onKeyDown={steps.onKeyDown} {...requiredFields} onSubmit={(event) => { requiredFields.onSubmit(event); if (!event.defaultPrevented) submit(event); }}>
          <StepProgress steps={steps} />
          <Step steps={steps} index={0} title="Your details">
            <Field label="Full name" required><input name="name" autoComplete="name" required maxLength={120} /></Field>
            <Field label="Email" required><input name="email" type="email" autoComplete="email" required /></Field>
          </Step>
          <Step steps={steps} index={1} title="Choose a password">
            <Field label="Password" required hint="At least 8 characters."><input name="password" type="password" autoComplete="new-password" required minLength={8} /></Field>
          </Step>
          <StepActions steps={steps} pending={pending} submit={<button type="submit" className="button" disabled={pending}>{pending ? 'Please wait…' : 'Create account'}</button>} />
        </form>
      )}
      <p className="small"><Link href={next === '/account' ? '/products' : next}>Continue as a guest</Link></p>
    </div>
  );
}
