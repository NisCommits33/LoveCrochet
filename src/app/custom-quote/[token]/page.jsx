import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { categories, formatPrice } from '../../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { formatCustomCompletion } from '../../../lib/custom-quote.mjs';
import { customQuotesAvailable, readCustomQuote } from '../../../lib/custom-quote-repository.mjs';
import { ApproveForm } from './approve-form';

export const metadata = { title: 'Custom quote', robots: { index: false, follow: false }, referrer: 'no-referrer' };
const expiryFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' });

export default async function CustomQuotePage({ params }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  await connection();
  const database = getCatalogDatabase();
  const quote = database && await customQuotesAvailable(database) && await readCustomQuote(database, token);

  return (
    <div className="container page-content delivery-offer-page">
      <div className="page-intro">
        <h1>Custom quote</h1>
        {quote && <p>Request {quote.reference} · Revision {quote.revision}</p>}
      </div>
      {!quote ? <p className="empty">This quote link is unavailable. Ask the studio for the current link.</p> : (
        <div className="checkout-layout">
          <section aria-labelledby="custom-quote-design">
            <h2 id="custom-quote-design">{quote.product_name ?? categories.find(({ id }) => id === quote.category)?.name ?? 'Your custom piece'}</h2>
            <p className="custom-design-notes">{quote.terms}</p>
            {quote.accepted_at ? <p className="checkout-notice" role="status">Custom quote approved. The studio will contact you about your piece.</p>
              : quote.expired ? <p className="empty">This quote has expired. Ask the studio for an updated quote.</p>
              : <ApproveForm token={token} />}
          </section>
          <aside className="cart-summary" aria-label="Quote summary">
            <h2>Quote summary</h2>
            <dl className="studio-facts">
              <div><dt>Quoted price</dt><dd>{formatPrice(quote.price)}</dd></div>
              <div><dt>Estimated completion</dt><dd>{formatCustomCompletion(quote.completion_date)}</dd></div>
              {!quote.accepted_at && <div><dt>Quote expires</dt><dd>{expiryFormat.format(quote.expires_at)} Nepal time</dd></div>}
            </dl>
            <p>No payment is due when you approve this quote.</p>
          </aside>
        </div>
      )}
    </div>
  );
}
