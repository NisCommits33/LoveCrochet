'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { orderStatuses, readOrderUpdateInput } from '../../../lib/order.mjs';
import { sendOrderEmail } from '../../../lib/order-email.mjs';
import { studioPageSize } from '../../../lib/studio-list.mjs';
import { sendRestockEmails } from '../../../lib/restock-email.mjs';
import { listOrders, ordersAvailable, updateOrder, updateOrdersStatus } from '../../../lib/order-repository.mjs';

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

const bulkTargets = { confirm: 'confirmed', ship: 'shipped', deliver: 'delivered', cancel: 'cancelled' };

// Moves several orders to the same status. Each keeps its delivery fee, and orders that cannot make that step are skipped.
export async function changeOrders(_previous, form) {
  await requireAdmin('/admin/orders');
  const status = bulkTargets[form.get('bulk')];
  const references = [...new Set(form.getAll('selected'))].filter((value) => typeof value === 'string' && /^LCO-[0-9A-F]{16}$/.test(value));
  if (!status) return { error: 'Choose what to do with the selected orders.' };
  if (!references.length) return { error: 'Select at least one order.' };
  if (references.length > studioPageSize) return { error: 'Select up to ' + studioPageSize + ' orders at a time.' };
  let changed = [];
  let skipped = [];
  try {
    const database = getCatalogDatabase();
    if (!database || !await ordersAvailable(database)) return { error: 'Orders are unavailable until the migration is applied.' };
    const client = await database.connect();
    try {
      ({ changed, skipped } = await updateOrdersStatus(client, references, status));
    } finally {
      client.release();
    }
    for (const reference of status === 'confirmed' ? changed : []) {
      const [order] = await listOrders(database, 0, { reference, limit: 1 });
      if (order?.email) after(() => sendOrderEmail('confirmed', order));
    }
    if (status === 'cancelled' && changed.length) after(() => sendRestockEmails(database));
  } catch (failure) {
    console.error('Orders could not be updated', failure.code ?? '');
    return { error: 'We could not update the orders. Please try again.' };
  }
  revalidatePath('/admin/orders');
  revalidatePath('/', 'layout');
  const summary = changed.length + ' ' + (changed.length === 1 ? 'order' : 'orders') + ' marked ' + orderStatuses[status].toLowerCase() + '.';
  if (skipped.length) return { error: (changed.length ? summary + ' ' : '') + skipped.length + ' could not be marked ' + orderStatuses[status].toLowerCase() + ' from their current status.' };
  return { message: summary };
}
