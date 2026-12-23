'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { buildInventory, products } from '../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { buildQuoteSnapshot } from '../../lib/delivery-quote.mjs';
import { readOrderInput } from '../../lib/order.mjs';
import { qualifiesForFreeDelivery } from '../../lib/free-delivery.mjs';
import { ordersAvailable, placeOrder } from '../../lib/order-repository.mjs';
import { getCustomer } from '../../lib/customer-auth';
import { sendOrderEmail } from '../../lib/order-email.mjs';

export async function placeCustomerOrder(_previous, form) {
  const { value, error } = readOrderInput(form);
  if (error) return { error };

  try {
    const database = getCatalogDatabase();
    if (!database) {
      const preview = buildQuoteSnapshot(value.lines, buildInventory(products));
      if (preview.error) return { error: preview.error };
      return { reference: 'DEMO-' + value.requestKey.slice(0, 8).toUpperCase(), payment: value.payment, preview: true, freeDelivery: qualifiesForFreeDelivery(preview.subtotal), madeToOrder: preview.items.some((item) => item.madeToOrder) };
    }
    if (!await ordersAvailable(database)) return { error: 'Ordering is currently unavailable.' };
    const client = await database.connect();
    let result;
    try {
      const customer = await getCustomer({ verify: true });
      result = await placeOrder(client, { ...value, userId: customer?.id ?? null });
    } finally {
      client.release();
    }
    if (result.error) return result;
    revalidatePath('/', 'layout');
    revalidatePath('/admin/orders');
    if (result.created && value.contact.email) {
      after(() => sendOrderEmail('received', {
        reference: result.reference, customer_name: value.contact.name, email: value.contact.email,
        district: value.destination.district, city: value.destination.city, address: value.destination.address, method: value.destination.method,
        payment_method: value.payment, items: result.items, subtotal: result.subtotal, discount: result.discount, delivery_fee: result.freeDelivery ? 0 : null, gift: value.gift,
      }));
    }
    return { reference: result.reference, payment: value.payment, discount: result.discount, freeDelivery: Boolean(result.freeDelivery), madeToOrder: Boolean(result.items?.some((item) => item.madeToOrder)) };
  } catch (error) {
    console.error('Order could not be saved', error.code ?? '');
    return { error: 'We could not place your order. Your bag and details are still here. Please try again.' };
  }
}
