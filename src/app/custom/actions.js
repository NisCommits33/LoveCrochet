'use server';

import { getCatalog, getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { readCustomRequestInput } from '../../lib/custom-request.mjs';
import { customRequestsAvailable, submitCustomRequest } from '../../lib/custom-request-repository.mjs';

export async function requestCustomPiece(_previous, form) {
  try {
    const { value, error } = await readCustomRequestInput(form);
    if (error) return { error };
    const { products, preview } = await getCatalog();
    const product = value.productSlug
      ? products.find((item) => item.slug === value.productSlug && item.category === value.category && item.customRange)
      : null;
    if (value.productSlug && !product) return { error: 'This piece is no longer available for customization. Start a new custom request.' };
    if (preview) return { preview: true, reference: 'DEMO-' + value.requestKey.slice(0, 8).toUpperCase() };
    const database = getCatalogDatabase();
    if (!database || !await customRequestsAvailable(database)) {
      return { error: 'Custom requests are currently unavailable.' };
    }
    return await submitCustomRequest(database, value, product);
  } catch (error) {
    console.error('Custom request could not be saved', error.code ?? '');
    return { error: 'We could not save your request. Please try again.' };
  }
}
