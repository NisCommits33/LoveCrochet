'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readDiscountInput } from '../../../lib/member-discount.mjs';
import { memberAccountsAvailable, saveDiscountSettings } from '../../../lib/member-discount-repository.mjs';

export async function saveDiscount(_previous, form) {
  const admin = await requireAdmin('/admin');
  const { error, settings } = readDiscountInput(form);
  if (error) return { error };
  try {
    const database = getCatalogDatabase();
    if (!database || !await memberAccountsAvailable(database)) return { error: 'Member discounts are unavailable until the migration is applied.' };
    await saveDiscountSettings(database, settings, admin.id);
  } catch (failure) {
    console.error('Member discount could not be saved', failure.code ?? '');
    return { error: 'We could not save the discount. Please try again.' };
  }
  revalidatePath('/admin/discount');
  revalidatePath('/checkout');
  revalidatePath('/account');
  return { saved: true };
}
