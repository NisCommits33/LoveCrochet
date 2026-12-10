'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readCustomQuoteTerms } from '../../../lib/custom-quote.mjs';
import { createCustomQuote, customQuotesAvailable } from '../../../lib/custom-quote-repository.mjs';

export async function saveCustomQuote(reference, form) {
  const admin = await requireAdmin('/admin/custom-requests');
  if (typeof reference !== 'string' || !/^LCC-[A-F0-9]{16}$/.test(reference)) return { error: 'This custom request could not be found.' };
  const { error, revision, terms } = readCustomQuoteTerms(form);
  if (error) return { error };
  let outcome;
  try {
    const database = getCatalogDatabase();
    if (!database || !await customQuotesAvailable(database)) return { error: 'Custom quotes are currently unavailable.' };
    outcome = await createCustomQuote(database, reference, revision, terms, admin.id);
    if (outcome.error) return outcome;
  } catch (error) {
    console.error('Custom quote could not be saved', error.code ?? '');
    return { error: 'We could not save the quote. Please try again.' };
  }
  revalidatePath('/admin/custom-requests');
  return { revision: outcome.revision, path: '/custom-quote/' + outcome.token };
}
