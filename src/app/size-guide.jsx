import { Ruler } from 'lucide-react';
import { sizeGuideFor } from '../lib/size-guide.mjs';

export function SizeGuide({ category }) {
  const guide = sizeGuideFor(category);
  if (!guide) return null;
  return (
    <details className="size-guide">
      <summary><Ruler aria-hidden="true" size={16} /> Size guide</summary>
      <table>
        <caption>Measurements in centimetres. Handmade pieces can vary slightly.</caption>
        <thead><tr><th scope="col">Size</th>{guide.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{guide.rows.map(([size, ...values]) => (
          <tr key={size}><th scope="row">{size}</th>{values.map((value, index) => <td key={guide.columns[index]}>{value}</td>)}</tr>
        ))}</tbody>
      </table>
    </details>
  );
}
