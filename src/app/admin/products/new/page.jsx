import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '../../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../../lib/catalog-source.mjs';
import { shopExtrasAvailable } from '../../../../lib/restock-repository.mjs';
import { saveProduct } from '../../actions';
import { ProductForm } from '../../forms';
import { loadStudioData, StudioHeading, StudioPage } from '../../studio';

export const metadata = { title: 'Add product' };

export default async function AddProductPage() {
  await requireAdmin();
  const story = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    return Boolean(database && await shopExtrasAvailable(database));
  });
  return (
    <StudioPage section="products">
      <Link className="text-link studio-back" href="/admin/products"><ArrowLeft size={16} aria-hidden="true" /> Back to products</Link>
      <StudioHeading title="Add product" description="Enter the listing details and choose when to publish." />
      <ProductForm story={Boolean(story)} save={saveProduct.bind(null, null)} />
    </StudioPage>
  );
}
