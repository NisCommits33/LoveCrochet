import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { buildInventory, categories } from '../../../lib/catalog.mjs';
import { getCatalog, getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { plainText } from '../../../lib/rich-text.mjs';
import { isMailConfigured } from '../../../lib/mailer.mjs';
import { shopExtrasAvailable } from '../../../lib/restock-repository.mjs';
import { readProductGallery } from '../../../lib/product-gallery.mjs';
import { VariantPicker } from '../../storefront-cart';
import { ProductCard } from '../../product-card';
import { ProductPhoto } from '../../product-photo';
import { SaveButton } from '../../saved-pieces';
import { SizeGuide } from '../../size-guide';
import { RichText } from '../../rich-text';
import { RestockForm } from './restock-form';
import { DeliveryReturns, OrderSteps } from './product-info';
import { isNewPiece } from '../../../lib/home-page.mjs';

// Stock emails are offered only when they can be stored and sent.
async function restockEmailsAvailable(product) {
  const database = getCatalogDatabase();
  if (!database || !isMailConfigured() || product.variants.every((variant) => variant.stock > 0)) return false;
  return shopExtrasAvailable(database).catch(() => false);
}

// Extra photos are a bonus: if they cannot be read, the main photo is still shown.
async function extraPhotos(product) {
  const database = getCatalogDatabase();
  if (!database || !product.image) return [];
  return readProductGallery(database, product.slug).catch(() => []);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  if (!product) return {};
  return {
    title: product.name,
    description: plainText(product.description).slice(0, 300),
    // Without a product photo, the shop's own preview image is inherited.
    ...(product.image && {
      openGraph: { type: 'website', siteName: 'loveCrochet', locale: 'en_NP', images: [{ url: product.image.url, alt: product.image.alt }] },
    }),
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  const [restock, extras] = await Promise.all([restockEmailsAvailable(product), extraPhotos(product)]);
  const category = categories.find((item) => item.id === product.category);
  const related = products.filter((item) => item.slug !== slug)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 3);

  return (
    <div className="container page-content">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link href="/products">Collection</Link><ChevronRight aria-hidden="true" size={13} />
        <Link href={'/products?category=' + category.id}>{category.name}</Link><ChevronRight aria-hidden="true" size={13} />
        <span aria-current="page">{product.name}</span>
      </nav>
      <article className="product-detail">
        {product.image ? (
          <ProductPhoto key={product.slug} images={[product.image, ...extras]} />
        ) : (
          <div className="product-swatch product-detail-swatch" style={{ '--product-paper': product.color }}>
            <span>Product photo pending</span>
          </div>
        )}
        <div className="product-copy">
          {isNewPiece(product.createdAt) && <p className="product-new"><span className="availability availability-new">New</span></p>}
          <h1>{product.name}</h1>
          <RichText value={product.description} className="product-description" />
          {product.variants.length > 0 ? (
            <VariantPicker key={product.slug} variants={product.variants} inventory={buildInventory(products)}
              madeToOrder={product.madeToOrder} leadDays={product.leadDays} productName={product.name}
              guide={<SizeGuide category={product.category} />} restock={restock ? RestockForm : undefined} />
          ) : (
            // A piece saved before options were required has no colour, size or price to buy yet. Staff add them in the studio.
            <section className="variant-panel" aria-labelledby="soon-heading">
              <h2 id="soon-heading">{product.madeToOrder ? 'Made to order' : 'Coming soon'}</h2>
              <p className="small">Online ordering for this piece opens soon. Save it to find it again.</p>
            </section>
          )}
          {product.variants.length > 0 && <OrderSteps madeToOrder={product.madeToOrder} leadDays={product.leadDays} />}
          <SaveButton slug={product.slug} name={product.name} label />
          {(product.makingHours || product.makingStory) && (
            <section className="making-story" aria-labelledby="making-heading">
              <h2 id="making-heading">How it was made</h2>
              {product.makingHours && <p className="making-hours"><strong>{product.makingHours}</strong> {product.makingHours === 1 ? 'hour' : 'hours'} of hand crochet</p>}
              {product.makingStory && <p className="making-text">{product.makingStory}</p>}
            </section>
          )}
          {(product.material || product.care) && (
            <details className="product-care">
              <summary>Materials and care</summary>
              <dl className="product-facts">
                {product.material && <div><dt>Materials</dt><dd>{product.material}</dd></div>}
                {product.care && <div><dt>Care</dt><dd>{product.care}</dd></div>}
              </dl>
            </details>
          )}
          <DeliveryReturns madeToOrder={product.madeToOrder} />
        </div>
      </article>
      <section className="detail-reviews" aria-labelledby="reviews-heading">
        <h2 id="reviews-heading">Customer reviews</h2>
        <p>No reviews yet.</p>
      </section>
      {related.length > 0 && (
        <section className="related-products" aria-labelledby="related-heading">
          <div className="section-heading"><h2 id="related-heading">More to explore</h2></div>
          <div className="product-grid">
            {related.map((item) => <ProductCard key={item.slug} product={item} />)}
          </div>
        </section>
      )}
    </div>
  );
}
