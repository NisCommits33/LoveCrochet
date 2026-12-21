'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readOrderUpdateInput } from '../../../lib/order.mjs';
import { sendOrderEmail } from '../../../lib/order-email.mjs';
import { sendRestockEmails } from '../../../lib/restock-email.mjs';
import { listOrders, ordersAvailable, updateOrder } from '../../../lib/order-repository.mjs';

export async function saveOrder(reference, currentStatus, _previous, form) {
  await requireAdmin('/admin/orders');
  if (!/^LCO-[0-9A-F]{16}$/.test(reference)) return { error: 'This order could not be found.' };
  const { error, fee, status } = readOrderUpdateInput(form, currentStatus);
  if (error) return { error };
  try {
    const database = getCatalogDatabase();
    if (!database || !await ordersAvailable(database)) return { error: 'Orders are unavailable until the migration is applied.' };
    const client = await database.connect();
    let outcome;
    try {
      outcome = await updateOrder(client, reference, { fee, status });
    } finally {
      client.release();
    }
    if (outcome.error) return outcome;
    if (status === 'confirmed' && currentStatus !== 'confirmed') {
      const [order] = await listOrders(database, 0, { reference, limit: 1 });
      if (order?.email) after(() => sendOrderEmail('confirmed', order));
    }
    // Cancelling returns the pieces to stock.
    if (status === 'cancelled' && currentStatus !== 'cancelled') after(() => sendRestockEmails(database));
  } catch (failure) {
    console.error('Order could not be updated', failure.code ?? '');
    return { error: 'We could not save the order. Please try again.' };
  }
  revalidatePath('/admin/orders');
  revalidatePath('/', 'layout');
  return { saved: true, status };
}
