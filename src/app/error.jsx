'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RotateCw } from 'lucide-react';

export default function ErrorPage({ error }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container page-content" role="alert">
      <title>Page unavailable · loveCrochet</title>
      <div className="page-intro">
        <h1>This page didn’t load</h1>
        <p>The problem is on our side and is often brief. Anything in your bag is still saved.</p>
      </div>
      <div className="hero-actions">
        {/* A full reload also restores the bag count in the header, which retry() would leave out. */}
        <button className="button" type="button" onClick={() => window.location.reload()}>Try again <RotateCw aria-hidden="true" size={16} /></button>
        <Link className="text-link" href="/">Go to the home page</Link>
      </div>
    </div>
  );
}
