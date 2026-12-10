'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readDeliveryOfferInput } from '../../../lib/delivery-quote.mjs';
import { createDeliveryOffer, deliveryOffersAvailable } from '../../../lib/delivery-offer-repository.mjs';

export async function saveOffer(reference, form) {
  const admin = await requireAdmin('/admin/delivery-quotes');
  const { error, revision, terms } = readDeliveryOfferInput(form);
  if (error) return { error };
  if (!/^LCQ-[0-9A-F]{16}$/.test(reference)) return { error: 'This request could not be found.' };

  let outcome;
  try {
    const database = getCatalogDatabase();
    if (!database || !await deliveryOffersAvailable(database)) return { error: 'Quote creation is unavailable until the migration is applied.' };
    outcome = await createDeliveryOffer(database, reference, revision, terms, admin.id);
    if (outcome.error) return outcome;
  } catch (error) {
    console.error('Delivery quote offer could not be saved', error.code ?? '');
    return { error: 'We could not save the quote. Please try again.' };
  }
  revalidatePath('/admin/delivery-quotes');
  revalidatePath('/admin');
  return { revision: outcome.revision, path: '/delivery-quote/' + outcome.token };
}
