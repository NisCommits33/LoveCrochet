import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getCatalogDatabase } from '../../../../lib/catalog-source.mjs';
import { getCustomer } from '../../../../lib/customer-auth';
import { memberAccountsAvailable, readMemberOrder } from '../../../../lib/member-discount-repository.mjs';
import { getContact } from '../../../../lib/site-config.mjs';
import { OrderDetails } from '../order-details';

export const metadata = { title: 'Order details' };

export default async function OrderDetailsPage({ params }) {
  const { reference } = await params;
  const customer = await getCustomer({ verify: true });
  if (!customer) redirect('/account/sign-in?next=' + encodeURIComponent('/account/orders/' + reference));
  if (!/^LCO-[0-9A-F]{16}$/.test(reference)) notFound();

  let order = null;
  let failed = false;
  try {
    const database = getCatalogDatabase();
    if (database && await memberAccountsAvailable(database)) order = await readMemberOrder(database, customer.id, reference);
  } catch (error) {
    failed = true;
    console.error('Order could not be loaded', error.code ?? '');
  }
  if (failed) {
    return (
      <div className="container page-content account-page">
        <Link className="text-link" href="/account"><ArrowLeft size={16} aria-hidden="true" /> Your orders</Link>
        <p className="studio-state">This order could not be loaded right now. Please try again in a moment.</p>
      </div>
    );
  }
  if (!order) notFound();

  return <OrderDetails order={order} contact={getContact().filter((link) => !link.external)} />;
}
