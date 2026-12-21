import { siteUrl } from '../lib/site-config.mjs';

export default function robots() {
  // Only the production deployment is indexable; previews stay hidden from search.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/account', '/auth', '/cart', '/saved', '/checkout', '/delivery-quote', '/delivery-quotes'] },
    sitemap: siteUrl + '/sitemap.xml',
  };
}
