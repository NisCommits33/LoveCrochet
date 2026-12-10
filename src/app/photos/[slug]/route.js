import { getAdminUser } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readStoredProductPhoto } from '../../../lib/product-photo.mjs';

export async function GET(_request, { params }) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return new Response('Not found', { status: 404 });
  try {
    const database = getCatalogDatabase();
    const photo = database && await readStoredProductPhoto(database, slug);
    if (!photo) return new Response('Not found', { status: 404 });
    const published = photo.status === 'published';
    if (!published && !await getAdminUser()) return new Response('Not found', { status: 404 });
    return new Response(photo.bytes, {
      headers: {
        'Content-Type': photo.type,
        'X-Content-Type-Options': 'nosniff',
        // The address carries a version, so a changed photo gets a new URL.
        'Cache-Control': published ? 'public, max-age=31536000, immutable' : 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Product photo could not be read', error.code ?? '');
    return new Response('Unavailable', { status: 503 });
  }
}
