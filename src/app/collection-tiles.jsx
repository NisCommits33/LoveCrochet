import Link from 'next/link';
import { MoveUpRight } from 'lucide-react';
import { categories } from '../lib/catalog.mjs';

const collections = [
  { id: 'dolls-plush', image: 'doll' },
  { id: 'sweaters', image: 'ivory-pullover' },
  { id: 'bags', image: 'bag' },
];

export function CollectionTiles() {
  return (
    <div className="collection-grid">
      {collections.map(({ id, image }) => (
        <Link className="collection-card" href={'/products?category=' + id} key={id}>
          <div className="card-media">
            <img src={'/editorial/' + image + '.webp'} alt="" loading="lazy" />
          </div>
          <div className="collection-card-label">
            <h3>{categories.find((category) => category.id === id).name}</h3>
            <span className="collection-arrow" aria-hidden="true"><MoveUpRight size={17} /></span>
          </div>
        </Link>
      ))}
    </div>
  );
}
