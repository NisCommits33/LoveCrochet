'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const storageKey = 'lovecrochet-theme';

// Runs before first paint: saved choice, otherwise the system setting.
export const themeScript = `(function(){try{var t=localStorage.getItem('${storageKey}');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

export function ThemeToggle() {
  const [dark, setDark] = useState(null);
  useEffect(() => setDark(document.documentElement.dataset.theme === 'dark'), []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try {
      window.localStorage.setItem(storageKey, next ? 'dark' : 'light');
    } catch {
      // The choice still applies for this visit.
    }
  }

  return (
    <button className="theme-toggle" type="button" aria-pressed={dark === true} aria-label="Dark mode" onClick={toggle} disabled={dark === null}>
      {dark ? <Sun size={18} strokeWidth={1.55} aria-hidden="true" /> : <Moon size={18} strokeWidth={1.55} aria-hidden="true" />}
    </button>
  );
}
