import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { readPublishedProducts } from '../../../lib/catalog-repository.mjs';
import { homeSettingsAvailable, listNewsletterSignups, readHomeSettings } from '../../../lib/home-repository.mjs';
import { loadStudioData, StudioHeading, StudioPage } from '../studio';
import { HomeForm } from './home-form';
import { SignupList } from './signup-list';

export const metadata = { title: 'Home page' };

export default async function HomeSettingsPage() {
  await requireAdmin();
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database) return null;
    if (!await homeSettingsAvailable(database)) return { available: false };
    const [settings, products, signups] = await Promise.all([
      readHomeSettings(database), readPublishedProducts(database), listNewsletterSignups(database),
    ]);
    return {
      available: true,
      settings,
      products: products.map(({ slug, name }) => ({ slug, name })),
      signups: signups.map((row) => ({ email: row.email, joined: new Date(row.created_at).toISOString() })),
    };
  });

  return (
    <StudioPage section="home">
      <StudioHeading title="Home page" description="Choose the piece whose story is told on the home page, and run a seasonal section for festivals." />
      {!data ? <p className="studio-state">The home page settings are currently unavailable.</p> :
        !data.available ? <p className="studio-state">Home page settings are unavailable until the home page migration is applied.</p> :
        <div className="studio-quote-detail">
          <section className="studio-card"><HomeForm settings={data.settings} products={data.products} /></section>
          <section className="studio-card" aria-labelledby="signups-heading"><SignupList signups={data.signups} /></section>
        </div>}
    </StudioPage>
  );
}
