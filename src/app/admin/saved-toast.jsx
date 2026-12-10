'use client';

import { useEffect } from 'react';
import { useToast } from '../toast';

export function SavedToast({ message }) {
  const toast = useToast();
  useEffect(() => {
    toast.success(message);
    const url = new URL(window.location.href);
    url.searchParams.delete('saved');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
