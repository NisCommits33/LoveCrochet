'use client';

import { useActionState } from 'react';
import { joinNewsletter } from './newsletter-actions';

export function NewsletterForm() {
  const [result, action, pending] = useActionState(joinNewsletter, {});
  if (result.saved) {
    return (
      <p className="newsletter-done" role="status">
        {result.preview ? 'Store preview: nothing was saved.' : 'Thank you. We will email you when new pieces are finished.'}
      </p>
    );
  }
  return (
    <form className="newsletter-form" action={action} noValidate>
      <label className="visually-hidden" htmlFor="newsletter-email">Email address</label>
      <div className="newsletter-row">
        <input id="newsletter-email" name="email" type="email" inputMode="email" autoComplete="email" required maxLength={254}
          placeholder="Your email address" aria-invalid={Boolean(result.error) || undefined}
          aria-describedby={result.error ? 'newsletter-error newsletter-consent' : 'newsletter-consent'} disabled={pending} />
        <button className="button" type="submit" disabled={pending}>{pending ? 'Joining…' : 'Join the list'}</button>
      </div>
      <div className="newsletter-trap" aria-hidden="true">
        <label htmlFor="newsletter-website">Leave this empty</label>
        <input id="newsletter-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {result.error && <p id="newsletter-error" className="newsletter-error" role="alert">{result.error}</p>}
      <p id="newsletter-consent" className="newsletter-consent">
        We only email about new pieces and studio news, a few times a year. Reply to any email to be taken off the list.
      </p>
    </form>
  );
}
