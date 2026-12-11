import { siteUrl } from '../lib/site-config.mjs';
import { getCatalog } from '../lib/catalog-source.mjs';

export default async function sitemap() {
  const { products } = await getCatalog().catch(() => ({ products: [] }));
  const pages = ['', '/products', '/custom', '/gallery', '/help'].map((path) => ({ url: siteUrl + path }));
  return [...pages, ...products.map((product) => ({ url: siteUrl + '/products/' + product.slug }))];
}
