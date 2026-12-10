import { CartPageContents } from '../storefront-cart';
import { buildInventory } from '../../lib/catalog.mjs';
import { getCatalog } from '../../lib/catalog-source.mjs';

export const metadata = { title: 'Your bag' };

export default async function CartPage() {
  const { products } = await getCatalog();
  const images = Object.fromEntries(products.map((product) => [product.slug, product.image ?? null]));
  return (
    <div className="container page-content">
      <div className="page-intro"><h1>Your bag</h1></div>
      <CartPageContents inventory={buildInventory(products)} images={images} />
    </div>
  );
}
