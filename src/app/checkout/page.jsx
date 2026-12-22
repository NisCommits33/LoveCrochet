import { randomUUID } from 'node:crypto';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { buildInventory } from '../../lib/catalog.mjs';
import { getCatalog, getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { orderAddressAvailable, ordersAvailable } from '../../lib/order-repository.mjs';
import { shopExtrasAvailable } from '../../lib/restock-repository.mjs';
import { getCustomer } from '../../lib/customer-auth';
import { hasUsedMemberDiscount, memberAccountsAvailable, readDiscountSettings } from '../../lib/member-discount-repository.mjs';
import { CheckoutForm } from './checkout-form';

export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const { products, preview } = await getCatalog();
  const database = getCatalogDatabase();
  const available = preview || (database && await ordersAvailable(database));
  const gifts = preview || Boolean(database && await shopExtrasAvailable(database));
  const customer = await getCustomer();
  const address = preview || Boolean(database && available && await orderAddressAvailable(database).catch(() => false));
  let member = null;
  try {
    if (database && !preview && await memberAccountsAvailable(database)) {
      const settings = await readDiscountSettings(database);
      member = {
        settings: settings?.enabled ? settings : null,
        customer: customer && { name: customer.name, email: customer.email },
        used: customer ? await hasUsedMemberDiscount(database, customer.id) : false,
      };
    }
  } catch (error) {
    console.error('Member discount could not be read', error.code ?? '');
  }

  return (
    <div className="container page-content checkout-page">
      <Link className="text-link" href="/cart"><ArrowLeft aria-hidden="true" size={16} /> Back to your bag</Link>
      <div className="page-intro">
        <h1>Checkout</h1>
        <p>{preview ? 'Place a demo order to try the flow. Nothing is saved or charged.' : 'Place your order now. The studio confirms your delivery fee and payment with you before dispatch.'}</p>
        {!preview && (customer
          ? <p className="checkout-account">Signed in as <strong>{customer.name || customer.email}</strong>. This order is saved to your account.</p>
          : <p className="checkout-account">Ordering as a guest. <Link className="text-link" href="/account/sign-in?next=/checkout">Sign in</Link> to keep your orders in one place.</p>)}
      </div>
      <CheckoutForm inventory={buildInventory(products)} initialRequestKey={randomUUID()} available={available} gifts={gifts} preview={preview} member={member} address={address} />
    </div>
  );
}
