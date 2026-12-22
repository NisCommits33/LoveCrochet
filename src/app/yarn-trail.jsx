'use client';

import { useEffect, useRef } from 'react';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const STITCH = [5, 7]; // drawn length and gap of the twist marks on the strand
const TIP = 0.68; // the ball sits this far down the screen while scrolling

// Lays the strand through the photos marked data-yarn="stop" and ends it at data-yarn="end".
function buildPath(root) {
  const origin = root.getBoundingClientRect();
  const box = (element) => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left - origin.left, right: rect.right - origin.left, top: rect.top - origin.top, width: rect.width, height: rect.height };
  };
  const stops = [...root.querySelectorAll('[data-yarn="stop"]')].map(box);
  const cardElement = root.querySelector('[data-yarn="card"]');
  const endElement = root.querySelector('[data-yarn="end"]');
  if (!stops.length || !cardElement || !endElement) return null;
  const card = box(cardElement);
  const end = box(endElement);
  const wide = origin.width >= 760;

  const centre = (stop) => stop.left + stop.width / 2;
  const [first] = stops;
  let d = wide
    ? `M${origin.width * 0.56} 0 C${origin.width * 0.56} ${first.top * 0.75}, ${centre(first)} ${first.top * 0.55}, ${centre(first)} ${first.top + 40}`
    : `M${centre(first)} ${first.top + first.height * 0.4}`;

  stops.forEach((stop, index) => {
    const next = stops[index + 1];
    const toRight = next ? centre(next) > centre(stop) : true;
    const exitX = toRight ? stop.right : stop.left;
    const exitY = stop.top + stop.height * 0.76;
    const inside = toRight ? -1 : 1;
    d += ` C${centre(stop)} ${stop.top + stop.height * 0.5}, ${exitX + inside * stop.width * 0.3} ${exitY}, ${exitX} ${exitY}`;
    if (next) {
      const reach = Math.abs(centre(next) - exitX);
      d += ` C${exitX - inside * reach * 0.75} ${exitY}, ${centre(next)} ${next.top - (next.top - exitY) * 0.5}, ${centre(next)} ${next.top + 30}`;
    }
  });

  // Down the free right edge of the custom card, then a small loop into the button.
  const last = stops[stops.length - 1];
  const exitY = last.top + last.height * 0.76;
  const edge = card.right - (wide ? 26 : 10);
  const endX = end.right + 14;
  const endY = end.top + end.height / 2;
  const loop = Math.min(26, (edge - endX) / 4);
  d += ` C${last.right + (edge - last.right) * 0.7} ${exitY}, ${edge} ${exitY + (card.top - exitY) * 0.4}, ${edge} ${card.top + 40}`;
  d += ` L${edge} ${endY - 70}`;
  d += ` C${edge} ${endY + 10}, ${endX + loop * 3} ${endY + loop}, ${endX + loop * 2} ${endY - loop * 0.4}`;
  d += ` S${endX + loop * 3} ${endY - loop * 1.6}, ${endX + loop * 2.4} ${endY - loop * 0.2}`;
  d += ` S${endX + loop} ${endY}, ${endX} ${endY}`;
  return { d, width: origin.width, height: origin.height, wide };
}

export function YarnTrail({ children }) {
  const root = useRef(null);
  const svg = useRef(null);

  useEffect(() => {
    const element = root.current;
    const line = svg.current;
    const [strand, twist] = line.querySelectorAll('.yarn-strand, .yarn-twist');
    const ball = line.querySelector('.yarn-ball');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let total = 0;
    let depth = []; // the lowest point reached at each step along the strand
    let wide = true;
    let drawn = 0;
    let frame = 0;

    // When the page is left, React removes it before this effect is cleaned up,
    // so a last resize or frame can still arrive with nothing left to draw on.
    const onPage = () => element.isConnected && element.offsetWidth > 0;

    function target() {
      if (motion.matches) return total;
      const y = window.innerHeight * TIP - element.getBoundingClientRect().top;
      let low = 0;
      let high = depth.length - 1;
      if (y >= depth[high]) return total;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (depth[middle] < y) low = middle + 1; else high = middle;
      }
      return (total * low) / (depth.length - 1);
    }

    function paint() {
      const length = clamp(drawn, 0, total);
      strand.style.strokeDasharray = length + ' ' + (total + 20);
      const [mark, gap] = STITCH;
      twist.style.strokeDasharray = (mark + ' ' + gap + ' ').repeat(Math.floor(length / (mark + gap))) + '0 ' + (total + 20);
      const point = strand.getPointAtLength(length);
      const scale = (wide ? 1 : 0.72) * (1 - 0.55 * (length / total)); // it unwinds, so it shrinks
      ball.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${length * 1.6}) scale(${scale})`);
    }

    function step() {
      frame = 0;
      if (!onPage()) return;
      const goal = target();
      const gap = goal - drawn;
      drawn = motion.matches || Math.abs(gap) < 0.5 ? goal : drawn + gap * 0.11;
      paint();
      if (drawn !== goal) frame = requestAnimationFrame(step);
    }
    const wake = () => { if (total && !frame) frame = requestAnimationFrame(step); };

    function measure() {
      if (!onPage()) return;
      const path = buildPath(element);
      if (!path) return;
      const share = total ? drawn / total : 0;
      line.setAttribute('viewBox', `0 0 ${path.width} ${path.height}`);
      strand.setAttribute('d', path.d);
      twist.setAttribute('d', path.d);
      wide = path.wide;
      total = strand.getTotalLength();
      const steps = 400;
      let lowest = 0;
      depth = Array.from({ length: steps + 1 }, (_, i) => (lowest = Math.max(lowest, strand.getPointAtLength((total * i) / steps).y)));
      drawn = share * total;
      line.dataset.ready = 'true';
      paint();
      wake();
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('scroll', wake, { passive: true });
    motion.addEventListener('change', wake);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', wake);
      motion.removeEventListener('change', wake);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="yarn-trail" ref={root}>
      <svg className="yarn-line" ref={svg} aria-hidden="true" focusable="false">
        <path className="yarn-strand" />
        <path className="yarn-twist" />
        <g className="yarn-ball">
          <circle r="24" />
          <path d="M-22 -8 Q0 -22 22 -8 M-24 1 Q0 -13 24 1 M-22 10 Q0 -4 22 10 M-9 -22 Q-20 2 -4 23 M3 -24 Q-8 2 8 22 M14 -19 Q6 4 18 15" />
        </g>
      </svg>
      {children}
    </div>
  );
}
