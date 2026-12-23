'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, Search, User, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ThemeToggle } from './theme-toggle';
import { CartBadge } from './storefront-cart';
import { BrandLogo } from './brand-logo';
import { formatPrice } from '../lib/catalog.mjs';
import { freeDeliveryMinimum } from '../lib/free-delivery.mjs';

const navigation = [
  { label: 'Collection', href: '/products' },
  { label: 'Gallery', href: '/gallery' },
  { label: 'Saved', href: '/saved' },
];

const helpLinks = [
  { label: 'Payment & delivery', href: '/help' },
  { label: 'Returns & refunds', href: '/help#returns' },
];

export function Wordmark({ href = '/', studio = false }) {
  return (
    <Link className="wordmark" href={href} aria-label={studio ? 'loveCrochet Studio' : 'loveCrochet home'}>
      <BrandLogo />
      {studio && <span className="studio-label">Studio</span>}
    </Link>
  );
}

// Search across the collection. The catalog page reads ?q= and filters by name and description.
function SearchForm({ id, autoFocus = false, onSubmit }) {
  return (
    <form className="header-search-form" action="/products" role="search" onSubmit={onSubmit}>
      <label className="visually-hidden" htmlFor={id}>Search the collection</label>
      <Search aria-hidden="true" size={18} />
      <input id={id} name="q" type="search" placeholder="Search bags, sweaters, bouquets…" autoFocus={autoFocus} enterKeyHint="search" />
      <button className="text-button" type="submit">Search</button>
    </form>
  );
}

// Shop header in the Phasezero pattern: text links on the left, the logo centred, Search, Account and Bag on the right.
// On phones: menu button, logo, Bag. On the home page it sits on the hero colour until the page scrolls.
export function SiteHeader({ preview, customer }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const menu = useRef(null);
  const searchButton = useRef(null);

  useEffect(() => {
    const read = () => setScrolled(window.scrollY > 4);
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, []);

  // Close both panels on every page change.
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const desktop = window.matchMedia('(min-width: 960px)');
    // The first link, not the search box, so a phone keyboard doesn't open by itself.
    menu.current?.querySelector('nav a')?.focus();
    const closeOnDesktop = (event) => { if (event.matches) setMenuOpen(false); };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus(); }
    };
    desktop.addEventListener('change', closeOnDesktop);
    document.addEventListener('keydown', closeOnEscape);
    return () => { desktop.removeEventListener('change', closeOnDesktop); document.removeEventListener('keydown', closeOnEscape); };
  }, [menuOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') { setSearchOpen(false); searchButton.current?.focus(); }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [searchOpen]);

  const closeAll = () => { setMenuOpen(false); setSearchOpen(false); };
  const current = (href) => (pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined);
  const accountHref = customer ? '/account' : '/account/sign-in';
  const accountLabel = customer ? customer.name.split(' ')[0] : 'Account';

  if (pathname.startsWith('/admin')) {
    return (
      <header className="studio-masthead">
        <div className="container">
          <Wordmark href="/admin" studio />
          <div className="header-actions"><ThemeToggle /><Link className="text-link" href="/">View storefront <ArrowUpRight aria-hidden="true" size={16} /></Link></div>
        </div>
      </header>
    );
  }

  return (
    <>
      {preview && <div className="announcement">Store preview <span aria-hidden="true">·</span> Sample products and prices</div>}
      <p className="announcement announcement-offer">
        <span>Free delivery across Nepal on orders of {formatPrice(freeDeliveryMinimum)} or more</span>
        <Link href="/help">Details</Link>
      </p>
      <header className="site-header" data-home={pathname === '/'} data-scrolled={scrolled || menuOpen || searchOpen}>
        <div className="container header-bar">
          <div className="header-start">
            <button className="header-menu-button" ref={menuButton} type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen} aria-controls="site-menu" onClick={() => { setSearchOpen(false); setMenuOpen(!menuOpen); }}>
              {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
            <nav className="header-links" aria-label="Main navigation">
              {navigation.map(({ href, label }) => <Link key={href} href={href} aria-current={current(href)}>{label}</Link>)}
            </nav>
          </div>
          <div className="header-logo"><Wordmark /></div>
          <div className="header-end">
            <button className="header-text-link header-desktop" ref={searchButton} type="button" aria-expanded={searchOpen} aria-controls="header-search"
              onClick={() => { setMenuOpen(false); setSearchOpen(!searchOpen); }}>
              <Search aria-hidden="true" size={15} /> Search
            </button>
            <Link className="header-text-link header-desktop" href={accountHref} aria-current={current('/account')}
              aria-label={customer ? 'Your account, ' + customer.name : 'Sign in to your account'}>{accountLabel}</Link>
            <span className="header-desktop"><ThemeToggle /></span>
            <CartBadge onNavigate={closeAll} />
          </div>
        </div>
        {searchOpen && (
          <div className="header-search" id="header-search">
            <div className="container"><SearchForm id="header-search-input" autoFocus onSubmit={() => setSearchOpen(false)} /></div>
          </div>
        )}
        <div className="header-menu" id="site-menu" ref={menu} data-open={menuOpen} hidden={!menuOpen}>
          <div className="container">
            <SearchForm id="menu-search-input" onSubmit={closeAll} />
            <nav aria-label="Menu">
              {navigation.map(({ href, label }) => <Link key={href} href={href} aria-current={current(href)} onClick={closeAll}>{label}</Link>)}
              <Link href={accountHref} aria-current={current('/account')} onClick={closeAll}>
                <User aria-hidden="true" size={18} strokeWidth={1.6} /> {customer ? 'Your account (' + accountLabel + ')' : 'Sign in or create an account'}
              </Link>
              {helpLinks.map(({ href, label }) => <Link key={href} href={href} onClick={closeAll}>{label}</Link>)}
            </nav>
            <div className="header-menu-theme"><ThemeToggle label /></div>
          </div>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ contact = [] }) {
  const pathname = usePathname();
  if (pathname.startsWith('/admin')) return null;

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Wordmark />
          <p>Handmade crochet, from our studio in Nepal to you.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <div className="footer-group">
            <h2>Explore</h2>
            <ul>{navigation.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </div>
          <div className="footer-group">
            <h2>Help</h2>
            <ul>{helpLinks.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </div>
          {contact.length > 0 && (
            <div className="footer-group footer-contact">
              <h2>Contact</h2>
              <ul>{contact.map(({ href, label, external }) => (
                <li key={href}><a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{label}</a></li>
              ))}</ul>
            </div>
          )}
        </nav>
      </div>
    </footer>
  );
}
