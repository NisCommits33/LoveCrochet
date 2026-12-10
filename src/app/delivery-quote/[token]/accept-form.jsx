'use client';

import { useActionState } from 'react';
import { acceptOffer } from './actions';
import { useActionToast } from '../../toast';

export function AcceptForm({ token }) {
  const [result, action, pending] = useActionState(acceptOffer, {});
  useActionToast(result);
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <button className="button" type="submit" disabled={pending}>{pending ? 'Accepting…' : 'Accept delivery quote'}</button>
    </form>
  );
}
