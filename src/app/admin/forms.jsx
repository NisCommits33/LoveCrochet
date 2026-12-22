'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Field } from '../form-field';
import { signIn } from './actions';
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
