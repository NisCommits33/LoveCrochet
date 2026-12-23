import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

const photos = [
  { image: 'ivory-pullover-worn', alt: 'Ivory open-stitch pullover worn with dark trousers' },
  { image: 'rose-sweater', alt: 'Dusty rose sweater in sunlight' },
  { image: 'striped-hat', alt: 'Plum and ivory striped crochet hat' },
  { image: 'gray-sweater', alt: 'Gray long-sleeve sweater laid flat on pink fabric' },
  { image: 'ivory-pullover', alt: 'Ivory open-stitch pullover on a hanger' },
  { image: 'sage-sweater', alt: 'Sage sweater laid out with the arms folded inward' },
  { image: 'woven-detail', alt: 'Close-up of a ribbed sweater cuff and collar' },
];

// instagram: the studio's Instagram address, linked under the home page preview when set.
export function StudioGallery({ preview = false, instagram = null }) {
  const selected = preview ? photos.slice(0, 3) : photos;

  return (
    <section className={'container ' + (preview ? 'gallery-preview' : 'page-content')} aria-labelledby="studio-heading">
      <div className="section-heading">
        {preview ? <h2 id="studio-heading">From the studio</h2> : <h1 id="studio-heading">Studio gallery</h1>}
        {preview && <Link className="text-link" href="/gallery">View photo gallery <ArrowRight aria-hidden="true" size={16} /></Link>}
      </div>
      <div className="studio-grid">
        {selected.map(({ image, alt }) => (
          <img key={image} src={'/editorial/' + image + '.webp'} alt={alt} loading="lazy" />
        ))}
      </div>
      {preview && instagram && (
        <p className="gallery-follow">
          See new pieces as they are finished.{' '}
          <a className="text-link" href={instagram} target="_blank" rel="noopener noreferrer">Follow us on Instagram <ArrowUpRight aria-hidden="true" size={15} /></a>
        </p>
      )}
    </section>
  );
}
