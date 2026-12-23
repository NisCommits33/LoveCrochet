import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { categories, formatPrice, formatRange, productPricing } from '../lib/catalog.mjs';
import { colourNames } from '../lib/home-page.mjs';
import { firstParagraph } from '../lib/rich-text.mjs';
import { ProductCard } from './product-card';

function priceLabel(product) {
  const { price, from } = productPricing(product);
  if (price === null) return product.customRange ? formatRange(product.customRange) : null;
  return (from ? 'From ' : '') + formatPrice(price);
}

function Thumbnail({ product, className }) {
  if (product.image) return <img className={className} src={product.image.url} alt="" loading="lazy" />;
  const category = categories.find((item) => item.id === product.category);
  return (
    <div className={className + ' product-swatch'} style={{ '--product-paper': product.color }} aria-hidden="true">
      <span>{category?.name}</span>
    </div>
  );
}

// A small card under the hero buttons that links to the newest piece.
export function JustFinished({ product }) {
  const price = priceLabel(product);
  return (
    <Link className="just-finished" href={'/products/' + product.slug}>
      <Thumbnail product={product} className="just-finished-photo" />
      <span className="just-finished-copy">
        <span className="eyebrow">Just finished</span>
        <span className="just-finished-name">{product.name}</span>
        {price && <span className="just-finished-price">{price}</span>}
      </span>
      <ArrowUpRight className="just-finished-arrow" aria-hidden="true" size={18} />
    </Link>
  );
}

function SectionHeading({ id, eyebrow, title, intro, link }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id}>{title}</h2>
        {intro && <p className="section-intro">{intro}</p>}
      </div>
      {link}
    </div>
  );
}

const viewAll = (label) => <Link className="text-link" href="/products">{label} <ArrowRight aria-hidden="true" size={16} /></Link>;

export function NewPieces({ pieces }) {
  return (
    <section className="container home-section new-pieces" aria-labelledby="new-heading">
      <SectionHeading id="new-heading" eyebrow="Fresh from the hook" title="New pieces"
        intro="The latest pieces to come off our hooks." link={viewAll('View all pieces')} />
      <div className="product-grid product-grid-wide">
        {pieces.map(({ product, isNew, secondImage }) => (
          <ProductCard key={product.slug} product={product} isNew={isNew} secondImage={secondImage} />
        ))}
      </div>
    </section>
  );
}

// One piece told in full: what it is, how it was made, and the colours it comes in.
export function PieceStory({ product }) {
  const colours = colourNames(product);
  const details = [
    product.material,
    product.makingHours ? 'About ' + product.makingHours + (product.makingHours === 1 ? ' hour' : ' hours') + ' of hand crochet' : null,
    product.madeToOrder && product.leadDays ? 'Made for you in about ' + product.leadDays + (product.leadDays === 1 ? ' day' : ' days') : null,
  ].filter(Boolean);
  const price = priceLabel(product);
  return (
    <section className="container piece-story" aria-labelledby="story-heading">
      <div className="piece-story-media">
        {product.image
          ? <img src={product.image.url} alt={product.image.alt} loading="lazy" />
          : <Thumbnail product={product} className="piece-story-swatch" />}
      </div>
      <div className="piece-story-copy">
        <p className="eyebrow">The story of a piece</p>
        <h2 id="story-heading">{product.name}</h2>
        {product.description && <p className="piece-story-lead">{firstParagraph(product.description)}</p>}
        {product.makingStory && <p className="piece-story-text">{product.makingStory}</p>}
        {details.length > 0 && <p className="piece-story-details">{details.join(' · ')}</p>}
        {colours.length > 1 && (
          <div className="piece-story-colours">
            <p id="story-colours">Comes in</p>
            <ul aria-labelledby="story-colours">{colours.map((colour) => <li key={colour}>{colour}</li>)}</ul>
          </div>
        )}
        <div className="piece-story-actions">
          {price && <p className="product-price">{price}</p>}
          <Link className="button" href={'/products/' + product.slug}>See this piece <ArrowRight aria-hidden="true" size={17} /></Link>
        </div>
      </div>
    </section>
  );
}

export function MostLoved({ pieces }) {
  return (
    <section className="container home-section" aria-labelledby="loved-heading">
      <SectionHeading id="loved-heading" eyebrow="Most loved" title="The pieces people keep choosing"
        intro="Our most ordered pieces so far." link={viewAll('View the collection')} />
      <div className="product-grid product-grid-wide">
        {pieces.map(({ product, secondImage }) => <ProductCard key={product.slug} product={product} secondImage={secondImage} />)}
      </div>
    </section>
  );
}

export function SeasonalEdit({ season }) {
  return (
    <section className="seasonal-edit" aria-labelledby="season-heading">
      <div className="container">
        <SectionHeading id="season-heading" eyebrow="Seasonal edit" title={season.title} intro={season.message || null} />
        <div className="product-grid product-grid-wide">
          {season.products.map((product) => <ProductCard key={product.slug} product={product} />)}
        </div>
      </div>
    </section>
  );
}
