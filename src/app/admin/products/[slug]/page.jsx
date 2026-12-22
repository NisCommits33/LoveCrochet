import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Copy, Eye } from 'lucide-react';
import { requireAdmin } from '../../../../lib/admin-auth';
import { madeToOrderAvailable, readAdminProduct } from '../../../../lib/admin-catalog-repository.mjs';
import { formatPrice } from '../../../../lib/catalog.mjs';
import { shopExtrasAvailable } from '../../../../lib/restock-repository.mjs';
import { getCatalogDatabase } from '../../../../lib/catalog-source.mjs';
import { readAdminGallery } from '../../../../lib/product-gallery.mjs';
import { saveProduct } from '../../actions';
import { ProductEditor } from '../product-editor';
import { ProductPhoto } from '../../../product-photo';
import { SavedToast } from '../../saved-toast';
import { loadStudioData, StudioHeading, StudioPage, StudioStatus } from '../../studio';
import { productStatuses } from '../../../../lib/studio-list.mjs';

export const metadata = { title: 'Edit product' };

export default async function EditProductPage({ params, searchParams }) {
  await requireAdmin();
  const { slug } = await params;
  const { saved, preview } = await searchParams;
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    return database && { product: await readAdminProduct(database, slug), story: await shopExtrasAvailable(database), gallery: await readAdminGallery(database, slug), madeToOrder: await madeToOrderAvailable(database) };
  });
  if (!data) return (
    <StudioPage section="products">
      <StudioHeading title="Edit product" />
      <p className="studio-state">The product catalog is currently unavailable.</p>
      <Link className="text-link" href="/admin/products">Back to products</Link>
    </StudioPage>
  );
  const { product, story, gallery, madeToOrder } = data;
  if (!product) notFound();

  if (preview === '1') {
    return (
      <StudioPage section="products">
        <Link className="text-link studio-back" href={'/admin/products/' + product.slug}><ArrowLeft size={16} aria-hidden="true" /> Back to editor</Link>
        <article className="product-detail">
          {product.coverUrl ? <ProductPhoto images={[{ url: product.coverUrl, alt: product.coverAlt }, ...(gallery ?? []).map((photo, index) => ({ url: photo.url, alt: product.name + ', photo ' + (index + 2) }))]} /> : (
            <div className="product-swatch product-detail-swatch"><span>Cover photo pending</span></div>
          )}
          <div>
            <p className="small">Private product preview</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            {product.variants.length > 0 && (
              <section className="variant-panel">
                <h2>Options</h2>
                <ul>
                  {product.variants.map((variant) => (
                    <li key={variant.id}>{variant.colorName} · {variant.size} · {formatPrice(variant.price)} · {product.madeToOrder ? 'Made to order' : variant.stock ? 'In stock' : 'Out of stock'}</li>
                  ))}
                </ul>
              </section>
            )}
            {product.madeToOrder && <p>Made to order{product.leadDays ? ' · about ' + product.leadDays + ' days to make' : ''}</p>}
            {product.makingHours && <p>Hours to make · {product.makingHours}</p>}
            {product.makingStory && <p className="making-text">{product.makingStory}</p>}
            {product.material && <p>Materials · {product.material}</p>}
            {product.care && <p>Care · {product.care}</p>}
          </div>
        </article>
      </StudioPage>
    );
  }

  return (
    <StudioPage section="products">
      <Link className="text-link studio-back" href="/admin/products"><ArrowLeft size={16} aria-hidden="true" /> Back to products</Link>
      <StudioHeading title={product.name}>
        <StudioStatus value={product.status} labels={productStatuses} />
        <Link className="text-link" href={'/admin/products/' + product.slug + '?preview=1'}><Eye size={16} aria-hidden="true" /> Preview saved product</Link>
        <Link className="text-link" href={'/admin/products/new?from=' + product.slug}><Copy size={16} aria-hidden="true" /> Duplicate</Link>
        {product.status === 'published' && <Link className="text-link" href={'/products/' + product.slug}>View published listing <ArrowUpRight size={16} aria-hidden="true" /></Link>}
      </StudioHeading>
      {saved === '1' && <SavedToast message={'Product saved as ' + product.status} />}
      <ProductEditor key={product.slug + '-' + product.status} product={product} story={story} gallery={gallery} madeToOrder={madeToOrder} save={saveProduct.bind(null, product.slug)} />
    </StudioPage>
  );
}
