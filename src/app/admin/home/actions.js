'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readPublishedProducts } from '../../../lib/catalog-repository.mjs';
import { readHomeSettingsInput } from '../../../lib/home-page.mjs';
import { homeSettingsAvailable, saveHomeSettings } from '../../../lib/home-repository.mjs';

export async function saveHome(_previous, form) {
  const admin = await requireAdmin('/admin');
  try {
    const database = getCatalogDatabase();
    if (!database || !await homeSettingsAvailable(database)) return { error: 'Home page settings are unavailable until the migration is applied.' };
    const published = (await readPublishedProducts(database)).map((product) => product.slug);
    const { error, settings } = readHomeSettingsInput(form, published);
    if (error) return { error };
    await saveHomeSettings(database, settings, admin.id);
  } catch (failure) {
    console.error('Home page settings could not be saved', failure.code ?? '');
    return { error: 'We could not save the home page. Please try again.' };
  }
  revalidatePath('/');
  revalidatePath('/admin/home');
  return { saved: true };
}
