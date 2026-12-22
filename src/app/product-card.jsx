import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SaveButton } from './saved-pieces';
import { categories, formatPrice, formatRange, productPricing } from '../lib/catalog.mjs';

// preview: shown inside the studio editor, without a link or save button.
export function ProductCard({ product, preview = false }) {
  const { price, ready, from } = productPricing(product);
  const category = categories.find((item) => item.id === product.category);
  const Wrapper = preview ? 'div' : Link;
  return (
    <article className="product-card">
      <Wrapper {...(preview ? { className: 'product-card-link' } : { href: '/products/' + product.slug, className: 'product-card-link' })}>
        <div className="card-media">
          {product.image ? (
            <img src={product.image.url} alt={product.image.alt} loading="lazy" />
          ) : (
            <div className="product-swatch" style={{ '--product-paper': product.color }} aria-hidden="true">
              <span>{category.name}</span>
            </div>
          )}
        </div>
        <div className="product-card-copy">
          <div className="product-availability">
            {price !== null && (
              <span className={ready ? 'availability availability-in-stock' : 'availability'}>
                {ready ? 'Ready to ship' : 'Out of stock'}
              </span>
            )}
            {price === null && product.customRange && <span className="availability">Made to order</span>}
          </div>
          <h3>{product.name}</h3>
          <p className="product-price">
            {price === null ? (product.customRange ? formatRange(product.customRange) : 'Price not set') : (from ? 'From ' : '') + formatPrice(price)}
          </p>
          <span className="product-card-action">View options <ArrowUpRight aria-hidden="true" size={14} /></span>
        </div>
      </Wrapper>
      {!preview && <SaveButton slug={product.slug} name={product.name} />}
    </article>
  );
}
