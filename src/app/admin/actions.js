'use server';

import { readProductPhoto, saveProductPhoto, uploadedPhotoUrl } from '../../lib/product-photo.mjs';
import { galleryAvailable, readGalleryForm, saveGallery } from '../../lib/product-gallery.mjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { adminSignInDestination, isAdminConfigured, requireAdmin } from '../../lib/admin-auth';
import { isAllowedAdmin, ProductInputError, validateProductInput } from '../../lib/admin-catalog-input.mjs';
import { saveAdminProduct } from '../../lib/admin-catalog-repository.mjs';
import { sendRestockEmails } from '../../lib/restock-email.mjs';
import { getCatalogDatabase } from '../../lib/catalog-source.mjs';
import { createClient } from '../../utils/supabase/server';

export async function signIn(destination, _state, form) {
  if (!isAdminConfigured()) return { error: 'Admin access has not been configured.' };
  const email = form.get('email');
  const password = form.get('password');
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return { error: 'Enter your email and password.' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error || !isAllowedAdmin(data.user?.id, process.env.ADMIN_USER_IDS)) {
    if (data.session) await supabase.auth.signOut({ scope: 'local' });
    return { error: 'Sign-in failed. Check your details or contact the store owner.' };
  }
  redirect(adminSignInDestination(destination));
}

export async function signOut() {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw new Error('Could not sign out. Try again.');
  redirect('/admin/sign-in');
}

export async function saveProduct(existingSlug, _state, form) {
  await requireAdmin();
  const database = getCatalogDatabase();
  if (!database) return { error: 'The store catalog database is not configured.' };

  const colors = form.getAll('variantColor');
  const sizes = form.getAll('variantSize');
  const prices = form.getAll('variantPrice');
  const quantities = form.getAll('variantStock');
  if ([sizes, prices, quantities].some((column) => column.length !== colors.length)) {
    return { error: 'The variant form is incomplete. Check each row.' };
  }
  const fields = ['name', 'category', 'description', 'material', 'care', 'coverUrl', 'coverAlt', 'customMin', 'customMax', 'saleType', 'makingHours', 'makingStory'];
  const input = Object.fromEntries(fields.map((field) => [field, form.get(field)]));
  input.slug = existingSlug ?? form.get('slug');
  input.variants = colors.map((colorName, index) => ({
    colorName, size: sizes[index], price: prices[index], stock: quantities[index],
  }));

  const { photo, error: photoError } = await readProductPhoto(form);
  if (photoError) return { error: photoError };
  if (photo) {
    input.coverUrl = uploadedPhotoUrl(input.slug, photo);
    // A device photo needs alt text; fall back to the product name so saving is never blocked.
    if (typeof input.coverAlt !== 'string' || !input.coverAlt.trim()) input.coverAlt = typeof input.name === 'string' ? input.name.trim() : '';
  }

  const { entries: gallery, error: galleryError } = await readGalleryForm(form);
  if (galleryError) return { error: galleryError };

  let product;
  try {
    product = validateProductInput(input, form.get('status'));
    const client = await database.connect();
    try {
      const withGallery = gallery && await galleryAvailable(client);
      await saveAdminProduct(client, product, existingSlug, {
        withinSave: async (transaction) => {
          if (photo) await saveProductPhoto(transaction, product.slug, photo);
          if (withGallery) await saveGallery(transaction, product.slug, gallery);
        },
      });
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof ProductInputError) return { error: error.message };
    if (error.code === '23505') return { error: 'This product URL or variant combination already exists.' };
    console.error('Catalog product save failed', error.code ?? '');
    return { error: 'The product could not be saved. Try again.' };
  }

  after(() => sendRestockEmails(database));
  revalidatePath('/');
  revalidatePath('/products');
  revalidatePath('/products/' + product.slug);
  revalidatePath('/admin');
  revalidatePath('/admin/products');
  redirect('/admin/products/' + product.slug + '?saved=1');
}
