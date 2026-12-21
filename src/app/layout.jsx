import { unstable_rethrow } from 'next/navigation';
import { ToastProvider } from './toast';
import { getCustomer } from '../lib/customer-auth';
import { InlineScript } from './inline-script';
import { themeScript } from './theme-toggle';
import { CartProvider } from './storefront-cart';
import { SiteFooter, SiteHeader } from './site-header';
import { buildInventory } from '../lib/catalog.mjs';
import { getCatalog } from '../lib/catalog-source.mjs';
import { getContact, siteUrl } from '../lib/site-config.mjs';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import './design-tokens.css';
import './styles.css';
import './admin/studio.css';

export const metadata = {
  title: { default: 'loveCrochet · Crochet worth keeping', template: '%s · loveCrochet' },
  description: 'Shop handmade crochet dolls, sweaters, bags and more from loveCrochet in Nepal.',
  metadataBase: new URL(siteUrl),
  openGraph: { type: 'website', siteName: 'loveCrochet', locale: 'en_NP' },
  twitter: { card: 'summary_large_image' },
};

export default async function RootLayout({ children }) {
  const { products, preview } = await getCatalog().catch((error) => {
    unstable_rethrow(error);
    console.error('Storefront inventory could not be loaded', error.code ?? '');
    return { products: [], preview: false };
  });
  const customer = await getCustomer();
  return (
    <html lang="en" suppressHydrationWarning>
      <head><InlineScript html={themeScript} /></head>
      <body>
        <CartProvider key={preview ? 'preview' : 'shop'} inventory={buildInventory(products)} cartNamespace={preview ? 'preview' : 'shop'}>
          <ToastProvider>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <SiteHeader preview={preview} customer={customer ? { name: customer.name } : null} />
          <main id="main-content" tabIndex={-1}>{children}</main>
          <SiteFooter contact={getContact()} />
          </ToastProvider>
        </CartProvider>
      </body>
    </html>
  );
}
