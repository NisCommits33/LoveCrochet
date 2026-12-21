import Link from 'next/link';
import { ArrowLeft, ArrowRight, Download } from 'lucide-react';
import { requireAdmin } from '../../../lib/admin-auth';
import { categories, formatPrice } from '../../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { customRequestsAvailable, getCustomRequest, listCustomRequests } from '../../../lib/custom-request-repository.mjs';
import { customQuotesAvailable, listCustomQuotes } from '../../../lib/custom-quote-repository.mjs';
import { customQuoteToday, formatCustomCompletion } from '../../../lib/custom-quote.mjs';
import { quoteStatuses, studioListHref, studioListParams, studioPageSize } from '../../../lib/studio-list.mjs';
import { loadStudioData, StudioHeading, StudioPage, StudioPagination, StudioStatus } from '../studio';
import { CustomQuoteForm } from './quote-form';

const queuePath = '/admin/custom-requests';
const dateFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' });
export const metadata = { title: 'Custom requests' };

function collectionName(category) {
  return categories.find(({ id }) => id === category)?.name ?? category;
}

function CustomQuotes({ reference, quotes }) {
  const [latest, ...history] = quotes;
  return (
    <section className="studio-card studio-quote-offer" aria-labelledby="custom-quote-heading">
      <h2 id="custom-quote-heading">Custom quote</h2>
      {latest && (
        <>
          <StudioStatus value={latest.accepted_at ? 'accepted' : latest.expired ? 'expired' : 'awaiting-acceptance'} labels={quoteStatuses} />
          <p>{formatPrice(latest.price)} · Estimated completion {formatCustomCompletion(latest.completion_date)}</p>
        </>
      )}
      {history.length > 0 && (
        <details>
          <summary>Quote history</summary>
          <ol className="studio-quote-items">
            {[latest, ...history].map((offer) => (
              <li key={offer.revision}><div>
                <strong>Revision {offer.revision} · {formatPrice(offer.price)}</strong>
                <p>Estimated completion {formatCustomCompletion(offer.completion_date)}</p>
                {offer.accepted_at && <p>Accepted {dateFormat.format(new Date(offer.accepted_at))}</p>}
                <p className="custom-design-notes">{offer.terms}</p>
              </div></li>
            ))}
          </ol>
        </details>
      )}
      <CustomQuoteForm request={reference} quote={latest} minDate={customQuoteToday()} />
    </section>
  );
}

export default async function CustomRequestsPage({ searchParams }) {
  const params = await searchParams;
  const reference = typeof params.request === 'string' && /^LCC-[A-F0-9]{16}$/.test(params.request) ? params.request : '';
  const { page } = studioListParams(params);
  await requireAdmin(studioListHref(queuePath, { request: reference }));

  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database || !await customRequestsAvailable(database)) return { available: false };
    const canQuote = await customQuotesAvailable(database);
    if (!reference) return { available: true, canQuote, requests: await listCustomRequests(database, (page - 1) * studioPageSize, canQuote) };
    const request = await getCustomRequest(database, reference);
    const quotes = canQuote && request ? await listCustomQuotes(database, reference) : [];
    return { available: true, canQuote, request, quotes };
  });
  const request = data?.request;

  return (
    <StudioPage section="custom">
      {reference && <Link className="text-link studio-back" href={studioListHref(queuePath, { page })}><ArrowLeft size={16} aria-hidden="true" /> Back to custom requests</Link>}
      <StudioHeading title={reference || 'Custom requests'} description={reference ? undefined : 'Review designs and sizing submitted by shoppers.'} />
      {!data?.available ? <p className="studio-state">The custom request queue is currently unavailable.</p> :
        reference ? (
          request ? (
            <div className="studio-quote-detail">
              <section className="studio-card" aria-labelledby="custom-guest">
                <h2 id="custom-guest">Shopper</h2>
                <dl className="studio-facts">
                  <div><dt>Name</dt><dd>{request.customer_name}</dd></div>
                  <div><dt>Phone</dt><dd>{request.phone}</dd></div>
                  {request.email && <div><dt>Email</dt><dd>{request.email}</dd></div>}
                  <div><dt>Requested</dt><dd>{dateFormat.format(new Date(request.created_at))}</dd></div>
                </dl>
              </section>
              <section className="studio-card" aria-labelledby="custom-design">
                <h2 id="custom-design">Requested piece</h2>
                <dl className="studio-facts">
                  <div><dt>Collection</dt><dd>{collectionName(request.category)}</dd></div>
                  {request.product_name && <div><dt>Based on</dt><dd>{request.product_name}</dd></div>}
                  {request.color && <div><dt>Colors</dt><dd>{request.color}</dd></div>}
                  {request.measurements && <div><dt>Size or measurements</dt><dd>{request.measurements}</dd></div>}
                </dl>
                <p className="custom-design-notes">{request.design}</p>
                {request.has_photo && <a className="text-link" href={queuePath + '/' + reference + '/photo'}><Download size={16} aria-hidden="true" /> Download reference photo</a>}
              </section>
              {data.canQuote ? <CustomQuotes reference={reference} quotes={data.quotes} /> :
                <p className="studio-state studio-quote-offer">Custom quote creation will be available after the database update.</p>}
            </div>
          ) : <p className="studio-state">This custom request could not be found.</p>
        ) : <>
          {data.requests.length === 0 ? <p className="studio-state">{page > 1 ? 'There are no requests on this page.' : 'No custom requests yet.'}</p> : (
            <ul className="studio-list">
              {data.requests.slice(0, studioPageSize).map((item) => (
                <li className="studio-list-row studio-request-row" key={item.reference}>
                  <div>
                    <Link className="studio-row-title" href={studioListHref(queuePath, { page, request: item.reference })}>{item.reference}</Link>
                    <p>{item.product_name ?? collectionName(item.category)} · {dateFormat.format(new Date(item.created_at))}</p>
                  </div>
                  {data.canQuote && <StudioStatus value={item.quote_status} labels={quoteStatuses} />}
                  <Link className="text-link studio-row-action" href={studioListHref(queuePath, { page, request: item.reference })} aria-label={'Open request ' + item.reference}>
                    Open request <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <StudioPagination path={queuePath} filters={{ page }} rowCount={data.requests.length} label="Custom request pages" />
        </>}
    </StudioPage>
  );
}
