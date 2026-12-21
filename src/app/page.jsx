import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { getCatalogOrEmpty } from '../lib/catalog-source.mjs';
import { CollectionJourney } from './collection-journey';
import { ProductCard } from './product-card';
import { HeroSlideshow } from './hero-slideshow';
import { StudioGallery } from './studio-gallery';
import { YarnTrail } from './yarn-trail';

export default async function Home() {
  const { products, preview } = await getCatalogOrEmpty();
  const featured = preview ? [products[0], products[1], products[5]] : products.slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <h1>Crochet<br /><em>worth keeping</em></h1>
            <p>Handmade dolls, sweaters, and bags. Choose a piece from the collection or explore made-to-order options.</p>
            <div className="hero-actions">
              <Link className="button" href="/products">Shop the collection <ArrowRight aria-hidden="true" size={17} /></Link>
              <Link className="text-link" href="#custom-work">Explore custom orders <ArrowUpRight aria-hidden="true" size={15} /></Link>
            </div>
          </div>
          <HeroSlideshow />
        </div>
      </section>
      <YarnTrail>
        <section className="container home-section" aria-labelledby="collections-heading">
          <div className="section-heading">
            <h2 id="collections-heading">Shop by collection</h2>
            <Link className="text-link" href="/products">View all pieces <ArrowRight aria-hidden="true" size={16} /></Link>
          </div>
          <CollectionJourney />
        </section>
        <section id="custom-work" className="container custom-feature" data-yarn="card" tabIndex={-1} aria-labelledby="custom-work-heading">
          <img className="custom-photo" src="/editorial/craft.webp" alt="Hands working cream yarn with a crochet hook" loading="lazy" />
          <div className="custom-copy">
            <h2 id="custom-work-heading">Made to<br /><em>your measurements</em></h2>
            <p>Choose a color, size, or detail that makes a piece yours. Browse the collection for made-to-order options and price ranges.</p>
            <Link className="button" data-yarn="end" href="/custom">Request a custom piece <ArrowRight aria-hidden="true" size={17} /></Link>
          </div>
        </section>
      </YarnTrail>
      {featured.length > 0 && (
        <section className="container home-section featured" aria-labelledby="featured-heading">
          <div className="section-heading">
            <h2 id="featured-heading">Featured pieces</h2>
            <Link className="text-link" href="/products">View the collection <ArrowRight aria-hidden="true" size={16} /></Link>
          </div>
          <div className="product-grid">
            {featured.map((product) => <ProductCard key={product.slug} product={product} />)}
          </div>
        </section>
      )}
      <StudioGallery preview />
    </>
  );
}
