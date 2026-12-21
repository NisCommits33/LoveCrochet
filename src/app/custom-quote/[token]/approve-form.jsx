'use client';

import { useActionState } from 'react';
import { approveQuote } from './actions';

export function ApproveForm({ token }) {
  const [result, action, pending] = useActionState(approveQuote, {});
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      {result.error && <p role="alert">{result.error}</p>}
      <button className="button" type="submit" disabled={pending}>{pending ? 'Approving…' : 'Approve custom quote'}</button>
    </form>
  );
}
