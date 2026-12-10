import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { formatPrice } from '../../../lib/catalog.mjs';
import { deliveryHandoffs, deliveryMethods } from '../../../lib/delivery-quote.mjs';
import { listQuoteRequests, quoteRequestsAvailable } from '../../../lib/delivery-quote-repository.mjs';
import { deliveryOffersAvailable } from '../../../lib/delivery-offer-repository.mjs';
import { quoteStatuses, studioListHref, studioListParams, studioPageSize } from '../../../lib/studio-list.mjs';
import { loadStudioData, StudioHeading, StudioPage, StudioPagination, StudioStatus } from '../studio';
import { OfferForm } from './offer-form';

export const metadata = { title: 'Delivery quote requests' };
const quotePath = '/admin/delivery-quotes';
const dateFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' });

function QuoteDate({ date }) {
  const value = new Date(date);
  return <time dateTime={value.toISOString()}>{dateFormat.format(value)}</time>;
}

function QuoteDetails({ request, canQuote }) {
  const hasOffer = request.quote_revision > 0;
  return (
    <div className="studio-quote-detail">
      <section className="studio-card" aria-labelledby="shopper-heading">
        <h2 id="shopper-heading">Shopper and delivery</h2>
        <dl className="studio-facts">
          <div><dt>Name</dt><dd>{request.customer_name}</dd></div>
          <div><dt>Phone</dt><dd>{request.phone}</dd></div>
          {request.email && <div><dt>Email</dt><dd>{request.email}</dd></div>}
          <div><dt>Destination</dt><dd>{request.city}, {request.district}</dd></div>
          <div><dt>Preferred method</dt><dd>{deliveryMethods[request.method]}</dd></div>
          <div><dt>Requested</dt><dd><QuoteDate date={request.created_at} /></dd></div>
        </dl>
      </section>
      <section className="studio-card" aria-labelledby="request-items-heading">
        <h2 id="request-items-heading">Requested items</h2>
        <ul className="studio-quote-items">
          {request.items.map((item) => (
            <li key={item.variantId}>
              <div><strong>{item.productName}</strong><p>{item.colorName} · {item.size} · Qty {item.quantity}</p></div>
              <strong>{formatPrice(item.price * item.quantity)}</strong>
            </li>
          ))}
        </ul>
        <dl className="quote-fees">
          <div><dt>Items subtotal</dt><dd>{formatPrice(request.subtotal)}</dd></div>
          {hasOffer && <>
            <div><dt>Delivery fee</dt><dd>{formatPrice(request.fee)}</dd></div>
            <div><dt>Quoted total</dt><dd>{formatPrice(request.subtotal + request.fee)}</dd></div>
          </>}
        </dl>
      </section>
      <section className="studio-card studio-quote-offer" aria-labelledby="quote-offer-heading">
        <h2 id="quote-offer-heading">Delivery quote</h2>
        {hasOffer && <dl className="studio-facts">
          <div><dt>Current revision</dt><dd>{request.quote_revision}</dd></div>
          <div><dt>Method</dt><dd>{deliveryMethods[request.quoted_method]}</dd></div>
          <div><dt>Estimated delivery</dt><dd>{request.timeframe}</dd></div>
          <div><dt>Handoff</dt><dd>{deliveryHandoffs[request.handoff]}</dd></div>
          {request.notes && <div><dt>Delivery notes</dt><dd>{request.notes}</dd></div>}
          {request.accepted_at ? <div><dt>Accepted</dt><dd><QuoteDate date={request.accepted_at} /></dd></div> :
            <div><dt>Expires</dt><dd><QuoteDate date={request.expires_at} /></dd></div>}
        </dl>}
        {canQuote && !request.accepted_at && <OfferForm request={{
          reference: request.reference, quote_revision: request.quote_revision,
          method: request.method, quoted_method: request.quoted_method,
          fee: request.fee, timeframe: request.timeframe, handoff: request.handoff, notes: request.notes,
        }} />}
      </section>
    </div>
  );
}

export default async function DeliveryQuotesPage({ searchParams }) {
  const params = await searchParams;
  const reference = typeof params.request === 'string' && /^LCQ-[0-9A-F]{16}$/.test(params.request) ? params.request : '';
  await requireAdmin(studioListHref(quotePath, { request: reference }));
  const filters = {
    ...studioListParams(params),
    status: typeof params.status === 'string' && Object.hasOwn(quoteStatuses, params.status) ? params.status : '',
  };
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database) return null;
    if (!await quoteRequestsAvailable(database)) return { canQuote: false, canRead: false, requests: [] };
    const canQuote = await deliveryOffersAvailable(database);
    const requests = reference
      ? await listQuoteRequests(database, 0, canQuote, { reference, limit: 1 })
      : await listQuoteRequests(database, (filters.page - 1) * studioPageSize, canQuote, filters);
    return { canQuote, canRead: true, requests };
  });
  const requests = data?.requests ?? [];
  const request = reference && requests[0];
  const hasFilters = Boolean(filters.query || filters.status);

  return (
    <StudioPage section="quotes">
      {reference && <Link className="text-link studio-back" href={studioListHref(quotePath, filters)}><ArrowLeft size={16} aria-hidden="true" /> Back to delivery quotes</Link>}
      <StudioHeading title={reference || 'Delivery quote requests'} description={reference ? undefined : 'Find requests and share delivery terms with shoppers.'}>
        {request && <StudioStatus value={request.quote_status} labels={quoteStatuses} />}
      </StudioHeading>
      {!data ? <p className="studio-state">The delivery quote queue is currently unavailable.</p> :
        !data.canRead && <p className="studio-state">Delivery quote requests are unavailable until the database migration is applied.</p>}
      {data?.canRead && !data.canQuote && <p className="studio-state">Creating quotes requires the delivery quote offers migration.</p>}
      {reference ? (
        request ? <QuoteDetails request={request} canQuote={data.canQuote} /> :
          data?.canRead && <p className="studio-state">This delivery quote request could not be found.</p>
      ) : data?.canRead && <>
        <form action={quotePath} role="search" aria-label="Find delivery quotes" className="studio-filters" key={JSON.stringify(filters)}>
          <div className="studio-filter-field"><label htmlFor="studio-quote-search">Search requests</label>
            <input id="studio-quote-search" name="q" type="search" maxLength={100} placeholder="Reference, city, or district" defaultValue={filters.query} /></div>
          <div className="studio-filter-field"><label htmlFor="studio-quote-status">Status</label>
            <select id="studio-quote-status" name="status" defaultValue={filters.status}>
            <option value="">All statuses</option>
            {Object.entries(quoteStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></div>
          <button type="submit" className="button studio-secondary">Apply filters</button>
          {hasFilters && <Link className="text-link" href={quotePath}>Clear filters</Link>}
        </form>
        {requests.length === 0 ? <p className="studio-state">{hasFilters ? 'No delivery requests match these filters.' : filters.page > 1 ? 'There are no requests on this page.' : 'No delivery quote requests yet.'}</p> : (
          <ul className="studio-list">
            {requests.slice(0, studioPageSize).map((item) => {
              const href = studioListHref(quotePath, { ...filters, request: item.reference });
              return (
                <li className="studio-list-row studio-request-row" key={item.reference}>
                  <div>
                    <Link className="studio-row-title" href={href}>{item.reference}</Link>
                    <p>{item.city}, {item.district} · {deliveryMethods[item.method]}</p>
                    <p><QuoteDate date={item.created_at} /></p>
                  </div>
                  <StudioStatus value={item.quote_status} labels={quoteStatuses} />
                  <Link className="text-link studio-row-action" href={href} aria-label={'Open request ' + item.reference}>Open request <ArrowRight size={16} aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
        )}
        <StudioPagination path={quotePath} filters={filters} rowCount={requests.length} label="Quote request pages" />
      </>}
    </StudioPage>
  );
}
