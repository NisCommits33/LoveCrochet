'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdmin } from '../../../lib/admin-auth';
import { setProductsStatus } from '../../../lib/admin-catalog-repository.mjs';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { sendRestockEmails } from '../../../lib/restock-email.mjs';
import { studioPageSize } from '../../../lib/studio-list.mjs';

const targets = { publish: 'published', draft: 'draft', archive: 'archived' };
const done = { published: 'published', draft: 'moved to drafts', archived: 'archived' };

export async function changeProducts(_previous, form) {
  await requireAdmin('/admin/products');
  const status = targets[form.get('bulk')];
  const slugs = [...new Set(form.getAll('selected'))].filter((slug) => typeof slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug));
  if (!status) return { error: 'Choose what to do with the selected products.' };
  if (!slugs.length) return { error: 'Select at least one product.' };
  if (slugs.length > studioPageSize) return { error: 'Select up to ' + studioPageSize + ' products at a time.' };
  let outcome;
  try {
    const database = getCatalogDatabase();
    if (!database) return { error: 'The product catalog is currently unavailable.' };
    outcome = await setProductsStatus(database, slugs, status);
    if (status === 'published' && outcome.changed) after(() => sendRestockEmails(database));
  } catch (error) {
    console.error('Products could not be updated', error.code ?? '');
    return { error: 'The products could not be updated. Try again.' };
  }
  revalidatePath('/', 'layout');
  const changed = outcome.changed + ' ' + (outcome.changed === 1 ? 'product' : 'products') + ' ' + done[status] + '.';
  if (outcome.skipped.length) {
    return { error: (outcome.changed ? changed + ' ' : '') + 'Not published: ' + outcome.skipped.map(({ name, reason }) => name + ' (' + reason + ')').join('; ') };
  }
  return { message: changed };
}
