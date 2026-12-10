'use server';

import { redirect } from 'next/navigation';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { acceptDeliveryOffer, deliveryOffersAvailable } from '../../../lib/delivery-offer-repository.mjs';

export async function acceptOffer(_state, form) {
  const token = form.get('token');
  try {
    const database = getCatalogDatabase();
    if (!database || !await deliveryOffersAvailable(database) || !await acceptDeliveryOffer(database, token)) {
      return { error: 'This quote is no longer available. Contact the studio for an updated link.' };
    }
  } catch (error) {
    console.error('Delivery quote acceptance failed', error.code ?? '');
    return { error: 'We could not save your acceptance. Please try again.' };
  }
  redirect('/delivery-quote/' + token);
}
