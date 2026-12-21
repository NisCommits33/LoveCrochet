import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const stops = [
  { id: 'dolls-plush', image: 'doll', name: 'Dolls & plush', note: 'Stitched by hand, one at a time', link: 'Shop dolls' },
  { id: 'sweaters', image: 'rose-sweater', name: 'Sweaters', note: 'Warm layers in soft yarn', link: 'Shop sweaters' },
  { id: 'bags', image: 'bag', name: 'Bags', note: 'Open stitches for every day', link: 'Shop bags' },
];

export function CollectionJourney() {
  return (
    <div className="journey">
      {stops.map(({ id, image, name, note, link }) => {
        const href = '/products?category=' + id;
        return (
          <article className="journey-stop" key={id}>
            <Link className="journey-photo" data-yarn="stop" href={href} tabIndex={-1} aria-hidden="true">
              <img src={'/editorial/' + image + '.webp'} alt="" loading="lazy" />
            </Link>
            <div className="journey-copy">
              <h3>{name}</h3>
              <p>{note}</p>
              <Link className="text-link" href={href}>{link} <ArrowRight aria-hidden="true" size={16} /></Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}
