'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { useEffect, useState } from 'react';

const slides = [
  { main: 'ivory-pullover-worn', inset: 'ivory-pullover', caption: 'Ivory crochet pullover', alt: 'Ivory open-stitch pullover worn with dark trousers', insetAlt: 'The same ivory crochet pullover on a hanger' },
  { main: 'rose-sweater', inset: 'stitched-sleeves', caption: 'Dusty rose sweater', alt: 'Dusty rose crochet sweater in sunlight', insetAlt: 'Close-up of stitched sleeves' },
  { main: 'striped-hat', inset: 'woven-detail', caption: 'Plum and ivory striped hat', alt: 'Plum and ivory striped crochet hat', insetAlt: 'Close-up of a ribbed cuff and collar' },
  { main: 'gray-sweater', inset: 'sage-sweater', caption: 'Soft sweaters in gray and sage', alt: 'Gray long-sleeve sweater laid flat on pink fabric', insetAlt: 'Sage sweater laid out with the arms folded inward' },
  { main: 'bag', inset: 'bag-detail', caption: 'Handmade crochet bag', alt: 'Handmade crochet bag', insetAlt: 'Close-up of the bag stitching' },
  { main: 'doll', inset: 'craft', caption: 'Crochet dolls and keepsakes', alt: 'Handmade crochet doll', insetAlt: 'Crochet work in progress' },
];

const INTERVAL = 5000;

export function HeroSlideshow() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => clearInterval(timer);
  }, [paused, reduced, index]);

  const current = slides[index];

  return (
    <figure
      className="hero-photos"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero-stage">
        {slides.map((slide, i) => (
          <img
            key={slide.main}
            className="hero-main-photo hero-slide"
            data-active={i === index}
            src={'/editorial/' + slide.main + '.webp'}
            alt={i === index ? slide.alt : ''}
            aria-hidden={i !== index}
            fetchPriority={i === 0 ? 'high' : undefined}
            loading={i === 0 ? undefined : 'lazy'}
          />
        ))}
        {slides.map((slide, i) => (
          <img
            key={slide.inset}
            className="hero-inset-photo hero-slide"
            data-active={i === index}
            src={'/editorial/' + slide.inset + '.webp'}
            alt={i === index ? slide.insetAlt : ''}
            aria-hidden={i !== index}
            loading={i === 0 ? undefined : 'lazy'}
          />
        ))}
      </div>
      <figcaption className="hero-caption">
        <span>{current.caption}</span>
        <Link className="text-link" href="/gallery">View gallery <ArrowUpRight aria-hidden="true" size={14} /></Link>
      </figcaption>
      <div className="hero-dots" role="group" aria-label="Choose a photo">
        {slides.map((slide, i) => (
          <button key={slide.main} type="button" className="hero-dot" aria-label={'Show photo ' + (i + 1) + ': ' + slide.caption} aria-current={i === index} onClick={() => setIndex(i)}>
            <span />
          </button>
        ))}
      </div>
    </figure>
  );
}
