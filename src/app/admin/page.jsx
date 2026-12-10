import Link from 'next/link';
import { ArrowRight, Plus } from 'lucide-react';
import { requireAdmin } from '../../lib/admin-auth';
import { getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { deliveryMethods } from '../../lib/delivery-quote.mjs';
import { listQuoteRequests, quoteRequestsAvailable } from '../../lib/delivery-quote-repository.mjs';
import { deliveryOffersAvailable } from '../../lib/delivery-offer-repository.mjs';
import { quoteStatuses, studioListHref } from '../../lib/studio-list.mjs';
import { loadStudioData, StudioHeading, StudioPage, StudioStatus } from './studio';

export const metadata = { title: 'Studio work queue' };

export default async function AdminPage() {
  await requireAdmin();
  const requests = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database || !await quoteRequestsAvailable(database)) return null;
    const hasOffers = await deliveryOffersAvailable(database);
    return listQuoteRequests(database, 0, hasOffers, { status: 'attention', limit: 5 });
  });

  return (
    <StudioPage section="queue">
      <StudioHeading title="Work queue" description="See which delivery requests need a reply.">
        <Link className="button" href="/admin/products/new"><Plus size={16} aria-hidden="true" /> Add product</Link>
      </StudioHeading>
      <section className="studio-queue" aria-labelledby="attention-heading">
        <div className="studio-section-heading">
          <h2 id="attention-heading">Quotes needing attention</h2>
          <Link className="text-link" href="/admin/delivery-quotes">View delivery quotes <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {!requests ? <p className="studio-state">The delivery quote queue is unavailable.</p> :
          requests.length === 0 ? <p className="studio-state">No delivery quotes need attention.</p> : (
            <ul className="studio-list">
              {requests.map((request) => (
                <li className="studio-list-row studio-work-row" key={request.reference}>
                  <div>
                    <Link className="studio-row-title" href={studioListHref('/admin/delivery-quotes', { request: request.reference })}>{request.reference}</Link>
                    <p>{request.city}, {request.district} · {deliveryMethods[request.method]}</p>
                  </div>
                  <StudioStatus value={request.quote_status} labels={quoteStatuses} />
                </li>
              ))}
            </ul>
          )}
      </section>
    </StudioPage>
  );
}
