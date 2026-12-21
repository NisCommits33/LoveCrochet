'use server';

import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { guestField, isEmail } from '../../../lib/guest-input.mjs';
import { isMailConfigured } from '../../../lib/mailer.mjs';
import { saveRestockRequest, shopExtrasAvailable } from '../../../lib/restock-repository.mjs';

export async function requestRestockEmail(_previous, form) {
  const variantId = guestField(form, 'variantId');
  const email = guestField(form, 'email');
  if (!isEmail(email)) return { error: 'Enter a valid email address.' };
  if (!variantId || variantId.length > 128) return { error: 'Choose a color and size first.' };
  try {
    const database = getCatalogDatabase();
    if (!database || !isMailConfigured() || !await shopExtrasAvailable(database)) return { error: 'Stock emails are not available right now.' };
    return await saveRestockRequest(database, variantId, email);
  } catch (error) {
    console.error('Restock request could not be saved', error.code ?? '');
    return { error: 'We could not save your email. Please try again.' };
  }
}
