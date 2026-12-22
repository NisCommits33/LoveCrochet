import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { formatPrice } from '../../../lib/catalog.mjs';
import { deliveryMethods } from '../../../lib/delivery-quote.mjs';
import { orderStatuses, paymentMethods } from '../../../lib/order.mjs';
import { listOrders, ordersAvailable } from '../../../lib/order-repository.mjs';
import { studioListHref, studioListParams, studioPageSize } from '../../../lib/studio-list.mjs';
import { loadStudioData, StudioHeading, StudioPage, StudioPagination, StudioStatus } from '../studio';
import { OrderForm } from './order-form';
import { BulkBar, SelectBox } from '../bulk-bar';
import { changeOrders } from './actions';

export const metadata = { title: 'Orders' };
const path = '/admin/orders';
const bulkForm = 'bulk-orders';
const bulkActions = [
  { value: 'confirm', label: 'Confirm' },
  { value: 'ship', label: 'Mark shipped' },
  { value: 'deliver', label: 'Mark delivered' },
  { value: 'cancel', label: 'Cancel', confirm: 'Cancel {count}? Their items go back into stock. This cannot be undone.' },
];
const dateFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium', timeStyle: 'short' });

function OrderDate({ date }) {
  const value = new Date(date);
  return <time dateTime={value.toISOString()}>{dateFormat.format(value)}</time>;
}

function OrderDetails({ order }) {
  return (
    <div className="studio-quote-detail">
      <section className="studio-card" aria-labelledby="order-shopper">
        <h2 id="order-shopper">Shopper and delivery</h2>
        <dl className="studio-facts">
          <div><dt>Name</dt><dd>{order.customer_name}</dd></div>
          <div><dt>Phone</dt><dd>{order.phone}</dd></div>
          {order.email && <div><dt>Email</dt><dd>{order.email}</dd></div>}
          <div><dt>Destination</dt><dd>{order.address && <>{order.address}<br /></>}{order.city}, {order.district}</dd></div>
          <div><dt>Delivery method</dt><dd>{deliveryMethods[order.method]}</dd></div>
          <div><dt>Payment</dt><dd>{paymentMethods[order.payment_method]}</dd></div>
          <div><dt>Placed</dt><dd><OrderDate date={order.created_at} /></dd></div>
        </dl>
      </section>
      {order.gift && (
        <section className="studio-card" aria-labelledby="order-gift">
          <h2 id="order-gift">This is a gift</h2>
          <dl className="studio-facts">
            {order.gift.recipient && <div><dt>Deliver to</dt><dd>{order.gift.recipient.name}</dd></div>}
            {order.gift.recipient && <div><dt>Receiver’s phone</dt><dd>{order.gift.recipient.phone}</dd></div>}
            <div><dt>Gift wrapping</dt><dd>{order.gift.wrap ? 'Yes' : 'No'}</dd></div>
            {order.gift.note && <div><dt>Note to include</dt><dd className="gift-note">{order.gift.note}</dd></div>}
          </dl>
        </section>
      )}
      <section className="studio-card" aria-labelledby="order-items">
        <h2 id="order-items">Items</h2>
        <ul className="studio-quote-items">
          {order.items.map((item) => (
            <li key={item.variantId}>
              <div><strong>{item.productName}</strong><p>{item.colorName} · {item.size} · Qty {item.quantity}</p></div>
              <strong>{formatPrice(item.price * item.quantity)}</strong>
            </li>
          ))}
        </ul>
        <dl className="quote-fees">
          <div><dt>Items subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && <div><dt>Member discount</dt><dd>−{formatPrice(order.discount)}</dd></div>}
          {order.delivery_fee !== null && <>
            <div><dt>Delivery fee</dt><dd>{formatPrice(order.delivery_fee)}</dd></div>
            <div><dt>Total</dt><dd>{formatPrice(order.subtotal - order.discount + order.delivery_fee)}</dd></div>
          </>}
        </dl>
      </section>
      <section className="studio-card" aria-labelledby="order-update">
        <h2 id="order-update">Manage order</h2>
        <OrderForm key={order.status + order.delivery_fee} order={{ reference: order.reference, status: order.status, delivery_fee: order.delivery_fee }} />
      </section>
    </div>
  );
}

export default async function OrdersPage({ searchParams }) {
  const params = await searchParams;
  const reference = typeof params.request === 'string' && /^LCO-[0-9A-F]{16}$/.test(params.request) ? params.request : '';
  await requireAdmin(studioListHref(path, { request: reference }));
  const filters = {
    ...studioListParams(params),
    status: typeof params.status === 'string' && Object.hasOwn(orderStatuses, params.status) ? params.status : '',
  };
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database) return null;
    if (!await ordersAvailable(database)) return { canRead: false, orders: [] };
    const orders = reference
      ? await listOrders(database, 0, { reference, limit: 1 })
      : await listOrders(database, (filters.page - 1) * studioPageSize, filters);
    return { canRead: true, orders };
  });
  const orders = data?.orders ?? [];
  const order = reference && orders[0];
  const hasFilters = Boolean(filters.query || filters.status);

  return (
    <StudioPage section="orders">
      {reference && <Link className="text-link studio-back" href={studioListHref(path, filters)}><ArrowLeft size={16} aria-hidden="true" /> Back to orders</Link>}
      <StudioHeading title={reference || 'Orders'} description={reference ? undefined : 'Confirm delivery fees, payment and dispatch for ready-to-ship orders.'}>
        {order && <StudioStatus value={order.status} labels={orderStatuses} />}
      </StudioHeading>
      {!data ? <p className="studio-state">Orders are currently unavailable.</p> :
        !data.canRead && <p className="studio-state">Orders are unavailable until the database migration is applied.</p>}
      {reference ? (
        order ? <OrderDetails order={order} /> : data?.canRead && <p className="studio-state">This order could not be found.</p>
      ) : data?.canRead && <>
        <form action={path} role="search" aria-label="Find orders" className="studio-filters" key={JSON.stringify(filters)}>
          <div className="studio-filter-field"><label htmlFor="studio-order-search">Search orders</label>
            <input id="studio-order-search" name="q" type="search" maxLength={100} placeholder="Reference, name, or city" defaultValue={filters.query} /></div>
          <div className="studio-filter-field"><label htmlFor="studio-order-status">Status</label>
            <select id="studio-order-status" name="status" defaultValue={filters.status}>
              <option value="">All statuses</option>
              {Object.entries(orderStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></div>
          <button type="submit" className="button studio-secondary">Apply filters</button>
          {hasFilters && <Link className="text-link" href={path}>Clear filters</Link>}
        </form>
        {orders.length === 0 ? <p className="studio-state">{hasFilters ? 'No orders match these filters.' : 'No orders yet.'}</p> : <>
          <p className="small studio-bulk-note">Confirming sends each shopper their confirmation email. Set delivery fees on each order first.</p>
          <BulkBar formId={bulkForm} action={changeOrders} actions={bulkActions} noun={['order', 'orders']} />
          <ul className="studio-list">
            {orders.slice(0, studioPageSize).map((item) => {
              const href = studioListHref(path, { ...filters, request: item.reference });
              return (
                <li className="studio-list-row studio-request-row" key={item.reference}>
                  <div className="studio-row-main">
                    <SelectBox formId={bulkForm} value={item.reference} label={'order ' + item.reference} />
                    <div>
                    <Link className="studio-row-title" href={href}>{item.reference}</Link>
                    <p>{item.customer_name} · {item.city}, {item.district} · {formatPrice(item.subtotal)}{item.gift ? ' · Gift' : ''}</p>
                    <p><OrderDate date={item.created_at} /></p>
                    </div>
                  </div>
                  <StudioStatus value={item.status} labels={orderStatuses} />
                  <Link className="text-link studio-row-action" href={href} aria-label={'Open order ' + item.reference}>Open order <ArrowRight size={16} aria-hidden="true" /></Link>
                </li>
              );
            })}
          </ul>
        </>}
        <StudioPagination path={path} filters={filters} rowCount={orders.length} label="Order pages" />
      </>}
    </StudioPage>
  );
}
