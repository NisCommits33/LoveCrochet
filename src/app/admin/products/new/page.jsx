import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '../../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../../lib/catalog-source.mjs';
import { shopExtrasAvailable } from '../../../../lib/restock-repository.mjs';
import { galleryAvailable } from '../../../../lib/product-gallery.mjs';
import { saveProduct } from '../../actions';
import { ProductEditor } from '../product-editor';
import { madeToOrderAvailable, readAdminProduct } from '../../../../lib/admin-catalog-repository.mjs';
import { loadStudioData, StudioHeading, StudioPage } from '../../studio';

export const metadata = { title: 'Add product' };

export default async function AddProductPage({ searchParams }) {
  await requireAdmin();
  const { from } = await searchParams;
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database) return { story: false, source: null, gallery: false, madeToOrder: false };
    const source = typeof from === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(from) ? await readAdminProduct(database, from) : null;
    return { story: await shopExtrasAvailable(database), source, gallery: await galleryAvailable(database), madeToOrder: await madeToOrderAvailable(database) };
  });
  // Duplicate copies everything except the web address and photos, which belong to the original.
  const source = data?.source;
  const initial = source && { ...source, name: source.name + ' (copy)', slug: '', coverUrl: '', coverAlt: '', status: 'draft' };
  return (
    <StudioPage section="products">
      <Link className="text-link studio-back" href="/admin/products"><ArrowLeft size={16} aria-hidden="true" /> Back to products</Link>
      <StudioHeading title={initial ? 'Duplicate ' + source.name : 'Add product'} description={initial ? 'A new draft with the same details. Add its own photos, then publish.' : 'Start with a photo, then fill in the details. Your work is kept on this device until you save.'} />
      <ProductEditor key={from ?? 'new'} initial={initial} story={Boolean(data?.story)} gallery={data?.gallery ? [] : null} madeToOrder={Boolean(data?.madeToOrder)} save={saveProduct.bind(null, null)} />
    </StudioPage>
  );
}
