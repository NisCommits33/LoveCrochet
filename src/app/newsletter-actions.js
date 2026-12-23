'use server';

import { revalidatePath } from 'next/cache';
import { getCatalogDatabase } from '../lib/catalog-source.mjs';
import { guestField, isEmail } from '../lib/guest-input.mjs';
import { homeSettingsAvailable, saveNewsletterSignup } from '../lib/home-repository.mjs';

export async function joinNewsletter(_previous, form) {
  // A field people never see. Automated sign-ups fill it in; they get the usual reply and nothing is saved.
  if (guestField(form, 'website')) return { saved: true };
  const email = guestField(form, 'email');
  if (!isEmail(email)) return { error: 'Enter a valid email address.' };
  try {
    const database = getCatalogDatabase();
    if (!database) return { saved: true, preview: true };
    if (!await homeSettingsAvailable(database)) return { error: 'Sign-ups open soon. Please try again later.' };
    await saveNewsletterSignup(database, email);
  } catch (error) {
    console.error('Newsletter sign-up could not be saved', error.code ?? '');
    return { error: 'We could not save your email. Please try again.' };
  }
  revalidatePath('/admin/home');
  return { saved: true };
}
