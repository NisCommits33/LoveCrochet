import { getAdminUser } from '../../../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../../../lib/catalog-source.mjs';
import { customRequestsAvailable, getCustomRequestPhoto } from '../../../../../lib/custom-request-repository.mjs';

const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function GET(_request, { params }) {
  const { reference } = await params;
  if (!/^LCC-[A-F0-9]{16}$/.test(reference) || !await getAdminUser()) {
    return new Response(null, { status: 404 });
  }
  const database = getCatalogDatabase();
  const file = database && await customRequestsAvailable(database) && await getCustomRequestPhoto(database, reference);
  if (!file || !Object.hasOwn(extensions, file.photo_type)) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(file.photo), {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': file.photo_type,
      'Content-Disposition': 'attachment; filename="' + reference + '.' + extensions[file.photo_type] + '"',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
