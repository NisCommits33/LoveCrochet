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
            <p>Handmade dolls, sweaters, and bags. Choose a ready-to-ship piece, or one we make for you in your colour and size.</p>
            <div className="hero-actions">
              <Link className="button" href="/products">Shop the collection <ArrowRight aria-hidden="true" size={17} /></Link>
              <Link className="text-link" href="#custom-work">Made to order <ArrowUpRight aria-hidden="true" size={15} /></Link>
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
            <p>Some pieces are made after you order, in the colour and size you pick. They go in your bag and are paid the same way as ready-to-ship pieces.</p>
            <Link className="button" data-yarn="end" href="/products">Browse the collection <ArrowRight aria-hidden="true" size={17} /></Link>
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
