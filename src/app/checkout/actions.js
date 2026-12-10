'use server';

import { revalidatePath } from 'next/cache';
import { buildInventory, products } from '../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { buildQuoteSnapshot } from '../../lib/delivery-quote.mjs';
import { readOrderInput } from '../../lib/order.mjs';
import { ordersAvailable, placeOrder } from '../../lib/order-repository.mjs';
import { getCustomer } from '../../lib/customer-auth';

export async function placeCustomerOrder(_previous, form) {
  const { value, error } = readOrderInput(form);
  if (error) return { error };

  try {
    const database = getCatalogDatabase();
    if (!database) {
      const preview = buildQuoteSnapshot(value.lines, buildInventory(products));
      if (preview.error) return { error: preview.error };
      return { reference: 'DEMO-' + value.requestKey.slice(0, 8).toUpperCase(), payment: value.payment, preview: true };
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
    return { reference: result.reference, payment: value.payment, discount: result.discount };
  } catch (error) {
    console.error('Order could not be saved', error.code ?? '');
    return { error: 'We could not place your order. Your bag and details are still here. Please try again.' };
  }
}
