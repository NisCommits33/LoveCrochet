import Link from 'next/link';
import { BadgePercent, ClipboardList, Inbox, LogOut, Package, Scissors, ShoppingBag } from 'lucide-react';
import { studioListHref, studioPageSize } from '../../lib/studio-list.mjs';
import { signOut } from './actions';

const sections = [
  { id: 'queue', href: '/admin', title: 'Work queue', Icon: Inbox },
  { id: 'products', href: '/admin/products', title: 'Products', Icon: Package },
  { id: 'orders', href: '/admin/orders', title: 'Orders', Icon: ShoppingBag },
  { id: 'discount', href: '/admin/discount', title: 'Member discount', Icon: BadgePercent },
  { id: 'quotes', href: '/admin/delivery-quotes', title: 'Delivery quotes', Icon: ClipboardList },
  { id: 'custom', href: '/admin/custom-requests', title: 'Custom requests', Icon: Scissors },
];

export function StudioPage({ section, children }) {
  return (
    <div className="container studio-layout">
      <aside className="studio-sidebar">
        <nav aria-label="Studio navigation">
          {sections.map(({ id, href, title, Icon }) => (
            <Link href={href} key={id} aria-current={section === id ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" /> {title}
            </Link>
          ))}
        </nav>
        <form action={signOut}>
          <button type="submit"><LogOut size={17} aria-hidden="true" /> Sign out</button>
        </form>
      </aside>
      <div className="studio-content">{children}</div>
    </div>
  );
}

export function StudioHeading({ title, description, children }) {
  return (
    <header className="studio-heading">
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {children && <div className="studio-heading-actions">{children}</div>}
    </header>
  );
}

export function StudioStatus({ value, labels }) {
  return <span className="studio-status" data-status={value}>{labels[value]}</span>;
}

export function StudioPagination({ path, filters, rowCount, label }) {
  if (filters.page === 1 && rowCount <= studioPageSize) return null;
  return (
    <nav className="studio-pagination" aria-label={label}>
      {filters.page > 1 && <Link className="text-link" href={studioListHref(path, { ...filters, page: filters.page - 1 })}>Previous page</Link>}
      <span>Page {filters.page}</span>
      {rowCount > studioPageSize && <Link className="text-link" href={studioListHref(path, { ...filters, page: filters.page + 1 })}>Next page</Link>}
    </nav>
  );
}

export async function loadStudioData(load) {
  try {
    return await load();
  } catch (error) {
    console.error('Studio data could not be loaded', error.code ?? '');
    return null;
  }
}
