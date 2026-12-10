import { categories } from './catalog.mjs';
import { guestField as field, isGuestRequestKey, readGuestContact } from './guest-input.mjs';

const maxPhotoSize = 512 * 1024;

function photoType(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
  if (bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) return 'image/jpeg';
  if (bytes.length >= 16 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
      && ['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii', 12, 16))) return 'image/webp';
  return '';
}

export async function readCustomRequestInput(form) {
  const requestKey = field(form, 'requestKey').toLowerCase();
  if (!isGuestRequestKey(requestKey)) return { error: 'Reload the request form and try again.' };
  const { contact, error } = readGuestContact(form);
  if (error) return { error };

  const category = field(form, 'category');
  const productSlug = field(form, 'product');
  const color = field(form, 'color');
  const measurements = field(form, 'measurements');
  const design = field(form, 'design');
  if (!categories.some(({ id }) => id === category)) return { error: 'Choose a collection for your request.' };
  if (productSlug.length > 80 || (productSlug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(productSlug))) {
    return { error: 'Start a new request from the product page.' };
  }
  if (color.length > 120 || measurements.length > 240) return { error: 'Shorten your color or measurement details.' };
  if (!design || design.length > 2000) return { error: 'Describe the piece you want in up to 2,000 characters.' };

  const file = form.get('photo');
  let photo = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > maxPhotoSize) return { error: 'Choose a reference photo of 512 KB or less.' };
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = photoType(bytes);
    if (!type || file.type !== type) return { error: 'Choose a JPG, PNG, or WebP reference photo.' };
    photo = { type, bytes };
  }
  return { value: { requestKey, contact, category, productSlug, color, measurements, design, photo } };
}
