import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireAdmin } from '../../../../lib/admin-auth';
import { saveProduct } from '../../actions';
import { ProductForm } from '../../forms';
import { StudioHeading, StudioPage } from '../../studio';

export const metadata = { title: 'Add product' };

export default async function AddProductPage() {
  await requireAdmin();
  return (
    <StudioPage section="products">
      <Link className="text-link studio-back" href="/admin/products"><ArrowLeft size={16} aria-hidden="true" /> Back to products</Link>
      <StudioHeading title="Add product" description="Enter the listing details and choose when to publish." />
      <ProductForm save={saveProduct.bind(null, null)} />
    </StudioPage>
  );
}
