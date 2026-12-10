import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { formatRange } from '../../lib/catalog.mjs';
import { getCatalog, getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { customRequestsAvailable } from '../../lib/custom-request-repository.mjs';
import { CustomForm } from './custom-form';

export const metadata = { title: 'Request a custom piece' };

export default async function CustomPage({ searchParams }) {
  const { product: slug } = await searchParams;
  const { products, preview } = await getCatalog();
  const product = products.find((item) => item.slug === slug && item.customRange);
  const database = getCatalogDatabase();
  const available = preview || (database && await customRequestsAvailable(database));

  return (
    <div className="container page-content custom-request-page">
      <div className="page-intro">
        <h1>Request a custom piece</h1>
        <p>{product ? 'Tell us how you would like to customize ' + product.name + '.' : 'Tell us what you would like us to make.'}</p>
      </div>
      <div className="checkout-layout">
        {slug && !product ? <p className="empty">That piece is unavailable for custom requests. <Link href="/custom">Start a general request</Link>.</p>
          : available ? <CustomForm key={product?.slug ?? 'general'} product={product} initialRequestKey={randomUUID()} preview={preview} />
          : <p className="empty">The studio will open custom requests soon.</p>}
        <aside className="cart-summary" aria-label="What happens next">
          <h2>{product?.name ?? 'Made to order'}</h2>
          {product && <p>Estimated range <strong>{formatRange(product.customRange)}</strong></p>}
          <p>We’ll review your design, materials, and sizing before confirming the price and timing. Sending a request is free.</p>
        </aside>
      </div>
    </div>
  );
}
