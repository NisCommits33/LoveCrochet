'use client';

import Link from 'next/link';
import { ArrowRight, Heart } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { ProductCard } from './product-card';
import { useToast } from './toast';

// Saved product slugs, newest first. They stay in this browser, like the bag.
const storageKey = 'lovecrochet-saved';
const none = [];
const listeners = new Set();
let cached = { raw: null, slugs: none };
let memory = null; // Used when browser storage is disabled.

function readSaved() {
  let raw = memory;
  try {
    raw = window.localStorage.getItem(storageKey) ?? memory;
  } catch {
    // Keep the copy in memory.
  }
  if (raw !== cached.raw) {
    let slugs = none;
    try {
      const parsed = JSON.parse(raw ?? '[]');
      if (Array.isArray(parsed)) slugs = parsed.filter((slug) => typeof slug === 'string');
    } catch {
      // Unreadable data counts as nothing saved.
    }
    cached = { raw, slugs };
  }
  return cached.slugs;
}

function subscribe(listener) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function writeSaved(slugs) {
  memory = JSON.stringify(slugs.slice(0, 200));
  try {
    window.localStorage.setItem(storageKey, memory);
  } catch {
    // This visit still remembers the saved pieces.
  }
  listeners.forEach((listener) => listener());
}

export function SaveButton({ slug, name, label = false }) {
  const saved = useSyncExternalStore(subscribe, readSaved, () => none).includes(slug);
  const toast = useToast();
  return (
    <button
      type="button"
      className={label ? 'save-button save-button-label' : 'save-button'}
      aria-pressed={saved}
      aria-label={label ? undefined : 'Save ' + name}
      onClick={() => {
        const others = readSaved().filter((item) => item !== slug);
        writeSaved(saved ? others : [slug, ...others]);
        if (saved) toast.info('Removed from saved pieces');
        else toast.success('Saved on this device', { action: { label: 'View saved', href: '/saved' } });
      }}
    >
      <Heart aria-hidden="true" size={18} strokeWidth={1.8} />
      {label && 'Save this piece'}
    </button>
  );
}

export function SavedPieces({ products }) {
  const slugs = useSyncExternalStore(subscribe, readSaved, () => null);
  if (slugs === null) return <p role="status">Loading your saved pieces…</p>;
  const pieces = slugs.map((slug) => products.find((product) => product.slug === slug)).filter(Boolean);
  if (!pieces.length) {
    return (
      <section className="empty">
        <p>{slugs.length ? 'The pieces you saved are no longer listed.' : 'Nothing saved yet. Tap the heart on a piece to keep it here.'}</p>
        <Link className="button" href="/products">Explore the collection <ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    );
  }
  return <div className="product-grid">{pieces.map((product) => <ProductCard key={product.slug} product={product} />)}</div>;
}
