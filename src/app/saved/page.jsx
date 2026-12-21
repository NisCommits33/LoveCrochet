import { getCatalog } from '../../lib/catalog-source.mjs';
import { SavedPieces } from '../saved-pieces';

export const metadata = { title: 'Saved pieces', robots: { index: false } };

export default async function SavedPage() {
  const { products } = await getCatalog();
  return (
    <div className="container page-content">
      <div className="page-intro">
        <h1>Saved pieces</h1>
        <p>Kept on this device only. Saving a piece doesn’t reserve it.</p>
      </div>
      <SavedPieces products={products} />
    </div>
  );
}
