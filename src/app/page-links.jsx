import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

// Previous and next links with numbered pages. hrefFor(page) builds each link, keeping the current filters.
export function PageLinks({ page, pages, hrefFor, label }) {
  if (pages <= 1) return null;
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="page-links" aria-label={label}>
      {page > 1 ? <Link className="page-step" href={hrefFor(page - 1)}><ArrowLeft aria-hidden="true" size={16} /> Previous</Link> : <span className="page-step" aria-hidden="true" />}
      <ol>
        {numbers.map((n, index) => (
          <li key={n}>
            {index > 0 && n - numbers[index - 1] > 1 && <span className="page-gap" aria-hidden="true">…</span>}
            <Link href={hrefFor(n)} aria-current={n === page ? 'page' : undefined} aria-label={'Page ' + n}>{n}</Link>
          </li>
        ))}
      </ol>
      {page < pages ? <Link className="page-step" href={hrefFor(page + 1)}>Next <ArrowRight aria-hidden="true" size={16} /></Link> : <span className="page-step" aria-hidden="true" />}
    </nav>
  );
}

export function pageNumber(value) {
  return typeof value === 'string' && /^[1-9]\d{0,4}$/.test(value) ? Number(value) : 1;
}
