import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { describeDatabaseError, getCatalogDatabase, getCatalogOrEmpty } from '../lib/catalog-source.mjs';
import { buildHomeSections, newPiecesLimit, previewHomeData } from '../lib/home-page.mjs';
import { readHomeData } from '../lib/home-repository.mjs';
import { getContact } from '../lib/site-config.mjs';
import { CollectionJourney } from './collection-journey';
import { HeroSlideshow } from './hero-slideshow';
import { JustFinished, MostLoved, NewPieces, PieceStory, SeasonalEdit } from './home-sections';
import { NewsletterForm } from './newsletter-form';
import { StudioGallery } from './studio-gallery';
import { YarnTrail } from './yarn-trail';

// The home page still shows its fixed sections when these extras cannot be read.
async function loadHomeData(preview) {
  if (preview) return previewHomeData;
  const database = getCatalogDatabase();
  if (!database) return {};
  try {
    // A few more best sellers than the section needs, in case some are no longer published.
    return await readHomeData(database, { newestLimit: newPiecesLimit, bestSellerLimit: 12 });
  } catch (error) {
    unstable_rethrow(error);
    console.error('Home page extras could not be loaded', describeDatabaseError(error));
    return {};
  }
}

export default async function Home() {
  const { products, preview } = await getCatalogOrEmpty();
  const sections = buildHomeSections(products, await loadHomeData(preview));
  const instagram = getContact().find((link) => link.label === 'Instagram')?.href ?? null;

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
            {sections.justFinished && <JustFinished product={sections.justFinished} />}
          </div>
          <HeroSlideshow />
        </div>
      </section>

      {sections.newPieces.length > 0 && <NewPieces pieces={sections.newPieces} />}

      <YarnTrail>
        <section className="container home-section" aria-labelledby="collections-heading">
          <div className="section-heading">
            <h2 id="collections-heading">Shop by collection</h2>
            <Link className="text-link" href="/products">View all pieces <ArrowRight aria-hidden="true" size={16} /></Link>
          </div>
          <CollectionJourney counts={products.length > 0 ? sections.counts : undefined} />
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

      {/* After the yarn trail, which runs from the collections straight into the made-to-order card. */}
      {sections.story && <PieceStory product={sections.story} />}

      {sections.mostLoved.length > 0 && <MostLoved pieces={sections.mostLoved} />}
      {sections.season && <SeasonalEdit season={sections.season} />}

      <StudioGallery preview instagram={instagram} />

      <section className="newsletter" aria-labelledby="newsletter-heading">
        <div className="container newsletter-inner">
          <div>
            <p className="eyebrow">Notes from the studio</p>
            <h2 id="newsletter-heading">Hear first when <em>new pieces</em> are finished</h2>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
