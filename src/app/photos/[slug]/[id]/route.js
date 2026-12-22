import { getAdminUser } from '../../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../../lib/catalog-source.mjs';
import { galleryAvailable, isGalleryPhotoId, readStoredGalleryPhoto } from '../../../../lib/product-gallery.mjs';

export async function GET(_request, { params }) {
  const { slug, id } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !isGalleryPhotoId(id)) return new Response('Not found', { status: 404 });
  try {
    const database = getCatalogDatabase();
    const photo = database && await galleryAvailable(database) && await readStoredGalleryPhoto(database, slug, id);
    if (!photo) return new Response('Not found', { status: 404 });
    const published = photo.status === 'published';
    if (!published && !await getAdminUser()) return new Response('Not found', { status: 404 });
    return new Response(photo.bytes, {
      headers: {
        'Content-Type': photo.type,
        'X-Content-Type-Options': 'nosniff',
        // A photo never changes at its address: a new upload gets a new id.
        'Cache-Control': published ? 'public, max-age=31536000, immutable' : 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Gallery photo could not be read', error.code ?? '');
    return new Response('Unavailable', { status: 503 });
  }
}
