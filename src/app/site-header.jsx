'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, User, X } from 'lucide-react';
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

export function SiteHeader({ preview, customer }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const menuLinks = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const desktop = window.matchMedia('(min-width: 960px)');
    menuLinks.current?.querySelector('a')?.focus();
    function closeOnDesktop(event) {
      if (event.matches) setMenuOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    }
    desktop.addEventListener('change', closeOnDesktop);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      desktop.removeEventListener('change', closeOnDesktop);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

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
      <header className="site-header">
        <div className="container header-inner">
          <div className="header-brand"><Wordmark /></div>
          <nav id="site-navigation" className="site-nav" aria-label="Main navigation" data-open={menuOpen} ref={menuLinks}>
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href || pathname.startsWith(href + '/') ? 'page' : undefined} onClick={closeMenu}>
                {label}
              </Link>
            ))}
            <div className="nav-theme"><ThemeToggle label /></div>
          </nav>
          <div className="header-actions">
            <span className="header-theme"><ThemeToggle /></span>
            <Link className="header-bag" href={customer ? '/account' : '/account/sign-in'} aria-label={customer ? 'Your account, ' + customer.name : 'Sign in'} onClick={closeMenu}>
              <User aria-hidden="true" size={18} strokeWidth={1.55} />
              {customer && <span className="account-name">{customer.name.split(' ')[0]}</span>}
            </Link>
            <CartBadge onNavigate={closeMenu} />
            <button
              className="menu-toggle"
              ref={menuButton}
              type="button"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="site-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />}
            </button>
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
