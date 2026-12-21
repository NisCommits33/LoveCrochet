'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { acceptCustomQuote, customQuotesAvailable } from '../../../lib/custom-quote-repository.mjs';

export async function approveQuote(_state, form) {
  const token = form.get('token');
  try {
    const database = getCatalogDatabase();
    if (!database || !await customQuotesAvailable(database) || !await acceptCustomQuote(database, token)) {
      return { error: 'This quote is no longer available. Ask the studio for an updated link.' };
    }
  } catch (error) {
    console.error('Custom quote approval failed', error.code ?? '');
    return { error: 'We could not save your approval. Please try again.' };
  }
  revalidatePath('/admin/custom-requests');
  redirect('/custom-quote/' + token);
}
