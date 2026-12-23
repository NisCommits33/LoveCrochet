'use client';

import { useRef, useState } from 'react';
import { Scan } from 'lucide-react';

// The main photo and any extra ones. Swipe on a phone, or pick a thumbnail.
export function ProductPhoto({ images }) {
  const track = useRef(null);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const several = images.length > 1;

  function onScroll() {
    const element = track.current;
    const index = Math.round(element.scrollLeft / element.clientWidth);
    if (index !== active) { setActive(index); setZoom(false); }
  }
  function show(index) {
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.current.scrollTo({ left: index * track.current.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    setActive(index);
    setZoom(false);
  }

  return (
    <div className="product-gallery">
      <div className="product-photo-track" ref={track} onScroll={several ? onScroll : undefined}
        {...(several && { role: 'group', 'aria-label': 'Product photos, ' + images.length + ' in all' })}>
        {images.map((image, index) => (
          <div className="product-photo" key={image.url} data-zoomed={zoom && index === active} aria-hidden={several && index !== active ? true : undefined}>
            <img className="product-detail-image" src={image.url} alt={image.alt} loading={index ? 'lazy' : undefined} />
          </div>
        ))}
      </div>
      {several && <span className="photo-count" aria-hidden="true">{active + 1} / {images.length}</span>}
      {several && (
        <div className="product-thumbs">
          {images.map((image, index) => (
            <button type="button" key={image.url} aria-label={'Show photo ' + (index + 1) + ' of ' + images.length}
              aria-current={index === active ? 'true' : undefined} onClick={() => show(index)}>
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <button className="text-button photo-toggle" type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
        <Scan aria-hidden="true" size={17} /> Stitch detail
      </button>
    </div>
  );
}
