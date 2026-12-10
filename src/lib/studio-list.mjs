export const studioPageSize = 25;

export const productStatuses = { draft: 'Draft', published: 'Published', archived: 'Archived' };
export const quoteStatuses = {
  'needs-quote': 'Needs quote',
  'awaiting-acceptance': 'Awaiting acceptance',
  accepted: 'Accepted',
  expired: 'Expired',
};

export function studioListParams(params) {
  return {
    query: typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '',
    page: typeof params.page === 'string' && /^[1-9]\d{0,5}$/.test(params.page) ? Number(params.page) : 1,
  };
}

export function studioListHref(path, { query, category, status, page, request } = {}) {
  const search = new URLSearchParams();
  if (query) search.set('q', query);
  if (category) search.set('category', category);
  if (status) search.set('status', status);
  if (page > 1) search.set('page', String(page));
  if (request) search.set('request', request);
  return search.size ? path + '?' + search : path;
}
