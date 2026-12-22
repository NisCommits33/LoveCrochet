'use client';


// Shrinks a photo from the device to a web-sized WebP (or JPEG) before upload.
// Extra gallery photos use a smaller limit, so several fit in one save.
export async function prepareImage(file, { maxSide = 1600, maxBytes = 850 * 1024 } = {}) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  for (const type of ['image/webp', 'image/jpeg']) {
    for (const quality of [0.88, 0.78, 0.66, 0.5]) {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
      if (blob?.type === type && blob.size <= maxBytes) {
        return new File([blob], type === 'image/webp' ? 'photo.webp' : 'photo.jpg', { type });
      }
    }
  }
  throw new Error('Photo could not be reduced enough.');
}
