import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { formatPrice } from '../../lib/catalog.mjs';
import { getCustomer } from '../../lib/customer-auth';
import { describeDiscount } from '../../lib/member-discount.mjs';
import { hasUsedMemberDiscount, listMemberOrders, memberAccountsAvailable, readDiscountSettings } from '../../lib/member-discount-repository.mjs';
import { orderStatuses } from '../../lib/order.mjs';
import { signOutCustomer } from './actions';
import { PageLinks, pageNumber } from '../page-links';

const ordersPerPage = 20;

export const metadata = { title: 'Your account' };
const dateFormat = new Intl.DateTimeFormat('en-NP', { timeZone: 'Asia/Kathmandu', dateStyle: 'medium' });

export default async function AccountPage({ searchParams }) {
  const page = pageNumber((await searchParams).page);
  const customer = await getCustomer({ verify: true });
  if (!customer) redirect('/account/sign-in?next=/account');

  let settings = null;
  let used = false;
  let orders = [];
  try {
    const database = getCatalogDatabase();
    if (database && await memberAccountsAvailable(database)) {
      settings = await readDiscountSettings(database);
      used = await hasUsedMemberDiscount(database, customer.id);
      orders = await listMemberOrders(database, customer.id, { offset: (page - 1) * ordersPerPage, limit: ordersPerPage + 1 });
    }
  } catch (error) {
    console.error('Account data could not be loaded', error.code ?? '');
  }

  return (
    <div className="container page-content account-page">
      <div className="page-intro">
        <h1>Hello, {customer.name}</h1>
        <p>{customer.email}</p>
      </div>
      <section className="cart-summary" aria-labelledby="member-benefit">
        <h2 id="member-benefit">Member benefit</h2>
        {!settings?.enabled ? <p>No member offer is running right now.</p> : used
          ? <p>You have used your first-order discount. Thank you for shopping with us.</p>
          : <p><strong>{describeDiscount(settings)}</strong> your first order{settings.min_subtotal > 0 ? ' over ' + formatPrice(settings.min_subtotal) : ''}. It is applied automatically at checkout.</p>}
        <Link className="button" href="/products">Shop the collection</Link>
      </section>
      <section className="account-orders" aria-labelledby="orders-heading">
        <h2 id="orders-heading">Your orders</h2>
        {orders.length === 0 ? <p>{page > 1 ? 'No more orders.' : 'No orders yet.'}</p> : (
          <ul className="studio-list">
            {orders.slice(0, ordersPerPage).map((order) => (
              <li key={order.reference}>
                <Link className="studio-list-row account-order-link" href={'/account/orders/' + order.reference}>
                  <div>
                    <strong>{order.reference}</strong>
                    <p>{dateFormat.format(new Date(order.created_at))} · {formatPrice(order.subtotal - order.discount)}{order.discount > 0 ? ' after member discount' : ''}</p>
                  </div>
                  <span className="studio-status" data-status={order.status}>{orderStatuses[order.status]}</span>
                  <ChevronRight className="account-order-arrow" size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <PageLinks page={page} pages={orders.length > ordersPerPage ? page + 1 : page} label="Order pages" hrefFor={(n) => n > 1 ? '/account?page=' + n : '/account'} />
      </section>
      <form action={signOutCustomer}><button type="submit" className="button studio-secondary">Sign out</button></form>
    </div>
  );
}
