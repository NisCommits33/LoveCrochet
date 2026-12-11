// Decorative crochet animation: yarn leaves the heart, a hook works rows of stitches. Pure SVG + CSS.
const rows = 5;
const cols = 7;

export function CrochetArt() {
  const stitches = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = 62 + c * 44 + (r % 2 ? 22 : 0);
      const y = 138 + r * 34;
      if (r % 2 && c === cols - 1) continue;
      stitches.push(
        <path key={r + '-' + c} className={'stitch stitch-row-' + (r + 1)} style={{ '--i': c }} d={`M${x - 8} ${y - 10} L${x} ${y + 9} L${x + 8} ${y - 10}`} />,
      );
    }
  }

  return (
    <svg className="crochet-art" viewBox="0 0 400 320" aria-hidden="true" focusable="false">
      <g className="art-heart">
        <image href="/brand/emblem.png" x="156" y="8" width="90" height="77" />
      </g>
      <path className="art-thread" d="M232 70 C 300 78, 330 100, 270 118 S 70 108, 62 128" pathLength="1" />
      <g className="art-swatch">{stitches}</g>
      <g className="art-hook">
        <line x1="0" y1="0" x2="34" y2="-44" className="hook-shaft" />
        <path className="hook-head" d="M34 -44 q6 -6 1 -11" />
        <line x1="26" y1="-34" x2="36" y2="-47" className="hook-grip" />
      </g>
    </svg>
  );
}
