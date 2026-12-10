'use client';

import { useState } from 'react';
import { Scan } from 'lucide-react';

export function ProductPhoto({ image }) {
  const [zoom, setZoom] = useState(false);

  return (
    <div className="product-gallery">
      <div className="product-photo" data-zoomed={zoom}>
        <img className="product-detail-image" src={image.url} alt={image.alt} />
      </div>
      <button className="text-button photo-toggle" type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        <Scan aria-hidden="true" size={17} /> Stitch detail
      </button>
    </div>
  );
}
