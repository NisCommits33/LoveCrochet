import Link from 'next/link';
import { ArrowUpRight, Package, Plus } from 'lucide-react';
import { requireAdmin } from '../../../lib/admin-auth';
import { listAdminProducts } from '../../../lib/admin-catalog-repository.mjs';
import { categories } from '../../../lib/catalog.mjs';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { productStatuses, studioListParams, studioPageSize } from '../../../lib/studio-list.mjs';
import { BulkBar, SelectBox } from '../bulk-bar';
import { changeProducts } from './actions';
import { loadStudioData, StudioHeading, StudioPage, StudioPagination, StudioStatus } from '../studio';

const catalogPath = '/admin/products';
const bulkForm = 'bulk-products';
const bulkActions = [
  { value: 'publish', label: 'Publish' },
  { value: 'draft', label: 'Move to drafts' },
  { value: 'archive', label: 'Archive', confirm: 'Archive {count}? They leave the shop. Past orders keep them, and you can publish them again later.' },
];
export const metadata = { title: 'Studio products' };

export default async function AdminProductsPage({ searchParams }) {
  await requireAdmin(catalogPath);
  const params = await searchParams;
  const filters = {
    ...studioListParams(params),
    category: categories.find(({ id }) => id === params.category)?.id ?? '',
    status: typeof params.status === 'string' && Object.hasOwn(productStatuses, params.status) ? params.status : '',
  };
  const products = await loadStudioData(() => {
    const database = getCatalogDatabase();
    return database && listAdminProducts(database, {
      ...filters, offset: (filters.page - 1) * studioPageSize, limit: studioPageSize + 1,
    });
  });
  const hasFilters = Boolean(filters.query || filters.category || filters.status);

  return (
    <StudioPage section="products">
      <StudioHeading title="Products" description="Manage listings, prices, and available stock.">
        <Link className="button" href="/admin/products/new"><Plus size={16} aria-hidden="true" /> Add product</Link>
      </StudioHeading>
      <form action={catalogPath} role="search" aria-label="Find products" className="studio-filters" key={JSON.stringify(filters)}>
        <div className="studio-filter-field"><label htmlFor="studio-product-search">Search products</label>
          <input id="studio-product-search" type="search" name="q" maxLength={100} placeholder="Product name or URL" defaultValue={filters.query} /></div>
        <div className="studio-filter-field"><label htmlFor="studio-product-category">Category</label>
          <select id="studio-product-category" name="category" defaultValue={filters.category}>
          <option value="">All categories</option>
          {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></div>
        <div className="studio-filter-field"><label htmlFor="studio-product-status">Status</label>
          <select id="studio-product-status" name="status" defaultValue={filters.status}>
          <option value="">All statuses</option>
          {Object.entries(productStatuses).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></div>
        <button type="submit" className="button studio-secondary">Apply filters</button>
        {hasFilters && <Link className="text-link" href={catalogPath}>Clear filters</Link>}
      </form>
      {!products ? <p className="studio-state">The product catalog is currently unavailable.</p> :
        products.length === 0 ? <p className="studio-state">{hasFilters ? 'No products match these filters.' : filters.page > 1 ? 'There are no products on this page.' : 'No products yet. Add a product to get started.'}</p> : <>
          <BulkBar formId={bulkForm} action={changeProducts} actions={bulkActions} noun={['product', 'products']} />
          <ul className="studio-list">
            {products.slice(0, studioPageSize).map((product) => (
              <li className="studio-list-row studio-product-row" key={product.slug}>
                <div className="studio-product-main">
                  <SelectBox formId={bulkForm} value={product.slug} label={product.name} />
                  <div className="studio-product-thumb">
                    {product.coverUrl ? <img src={product.coverUrl} alt="" loading="lazy" /> : <Package size={21} aria-hidden="true" />}
                  </div>
                  <div>
                    <Link className="studio-row-title" href={'/admin/products/' + product.slug}>{product.name}</Link>
                    <p>{categories.find(({ id }) => id === product.category)?.name} · {product.madeToOrder ? 'Made to order' : product.stock + ' in stock'}</p>
                    {product.options === 0 && product.status === 'published' && <p className="studio-warning">Customers can’t order this yet. Add a colour, size and price.</p>}
                  </div>
                </div>
                <StudioStatus value={product.status} labels={productStatuses} />
                <Link className="text-link studio-row-action" href={'/admin/products/' + product.slug} aria-label={'Edit ' + product.name}>Edit <ArrowUpRight size={15} aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
        </>}
      {products && <StudioPagination path={catalogPath} filters={filters} rowCount={products.length} label="Product pages" />}
    </StudioPage>
  );
}
