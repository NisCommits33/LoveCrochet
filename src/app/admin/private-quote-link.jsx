'use client';

import { useEffect, useRef } from 'react';
import { useToast } from '../toast';

export function PrivateQuoteLink({ path }) {
  const input = useRef(null);
  const toast = useToast();
  const link = path && typeof window !== 'undefined' ? window.location.origin + path : '';
  useEffect(() => { if (link) input.current?.focus(); }, [link]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied');
    } catch {
      input.current?.focus();
      input.current?.select();
      toast.warning('Select and copy this link to share it');
    }
  }

  if (!link) return null;
  return (
    <div className="checkout-notice">
      <label>Private customer link<input ref={input} readOnly value={link} /></label>
      <div className="admin-actions">
        <button className="text-button" type="button" onClick={copyLink}>Copy customer link</button>
      </div>
      <p className="small">Share this link only with the shopper. It can be used to accept the quote for seven days.</p>
    </div>
  );
}
