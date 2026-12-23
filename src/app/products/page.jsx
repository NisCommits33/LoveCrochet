import Link from 'next/link';
import { categories, productPricing } from '../../lib/catalog.mjs';
import { getCatalog } from '../../lib/catalog-source.mjs';
import { plainText } from '../../lib/rich-text.mjs';
import { CollectionTiles } from '../collection-tiles';
import { ProductCard } from '../product-card';
import { PageLinks, pageNumber } from '../page-links';

const perPage = 24; // fills rows of 2, 3 or 4

export const metadata = { title: 'Collection' };

export default async function Catalog({ searchParams }) {
  const params = await searchParams;
  const { products, preview } = await getCatalog();
  const category = categories.find((item) => item.id === params.category);
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const readyOnly = params.ready === '1';
  const sort = ['name', 'price-up', 'price-down'].includes(params.sort) ? params.sort : '';
  const visible = products.filter((product) => {
    const inCategory = !category || product.category === category.id;
    const searchable = [product.name, plainText(product.description), categories.find((item) => item.id === product.category).name];
    return inCategory && (!readyOnly || productPricing(product).ready)
      && searchable.join(' ').toLowerCase().includes(query.toLowerCase());
  });
  if (sort === 'name') visible.sort((a, b) => a.name.localeCompare(b.name));
  if (sort.startsWith('price-')) {
    const startingPrice = (product) => productPricing(product).price ?? product.customRange[0];
    const direction = sort === 'price-up' ? 1 : -1;
    visible.sort((a, b) => direction * (startingPrice(a) - startingPrice(b)));
  }
  const pages = Math.max(1, Math.ceil(visible.length / perPage));
  const page = Math.min(pageNumber(params.page), pages);
  const shown = visible.slice((page - 1) * perPage, page * perPage);
  return (
    <div className="container page-content catalog-page">
      <div className="page-intro">
        <h1>{category?.name ?? 'Shop the collection'}</h1>
        <p>Hand-crocheted pieces from loveCrochet in Nepal.</p>
        {preview && <p className="small">Illustrative listings and sample stock for the store preview.</p>}
      </div>
      {!category && !query && <CollectionTiles />}
      <nav className="category-links" aria-label="Product categories">
        <Link aria-current={category ? undefined : 'page'} href={catalogLink(null, query, readyOnly, sort)}>All products</Link>
        {categories.map((item) => <Link key={item.id} aria-current={category?.id === item.id ? 'page' : undefined} href={catalogLink(item.id, query, readyOnly, sort)}>{item.name}</Link>)}
      </nav>
      <form key={catalogLink(category?.id, query, readyOnly, sort)} action="/products" className="catalog-search" role="search">
        <div className="catalog-search-field">
          <label htmlFor="catalog-query">Search products</label>
          <input id="catalog-query" name="q" type="search" defaultValue={query} placeholder="Search by product name" />
        </div>
        {category && <input type="hidden" name="category" value={category.id} />}
        <label className="stock-filter"><input type="checkbox" name="ready" value="1" defaultChecked={readyOnly} /> Ready to ship</label>
        <div className="catalog-sort">
          <label htmlFor="catalog-sort">Sort by</label>
          <select id="catalog-sort" name="sort" defaultValue={sort}>
            <option value="">Featured</option>
            <option value="price-up">Price: low to high</option>
            <option value="price-down">Price: high to low</option>
            <option value="name">Name: A–Z</option>
          </select>
        </div>
        <button className="button" type="submit">Search</button>
      </form>
      <p className="catalog-count">{pages > 1 ? 'Showing ' + ((page - 1) * perPage + 1) + '–' + ((page - 1) * perPage + shown.length) + ' of ' + visible.length + ' pieces' : visible.length + ' ' + (visible.length === 1 ? 'piece' : 'pieces')}</p>
      {visible.length > 0 ? (
        <div className="product-grid">{shown.map((product) => <ProductCard key={product.slug} product={product} />)}</div>
      ) : <p className="empty">{query || readyOnly ? 'No pieces match these filters. ' : 'No products are listed here yet. '}
        {(query || readyOnly) && <Link href={catalogLink(category?.id, '', false, sort)}>Clear filters</Link>}
      </p>}
      <PageLinks page={page} pages={pages} label="Collection pages" hrefFor={(n) => catalogLink(category?.id, query, readyOnly, sort, n)} />
    </div>
  );
}

function catalogLink(category, query, readyOnly, sort, page = 1) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (query) params.set('q', query);
  if (readyOnly) params.set('ready', '1');
  if (sort) params.set('sort', sort);
  if (page > 1) params.set('page', String(page));
  return params.size ? '/products?' + params : '/products';
}
