import { requireAdmin } from '../../../lib/admin-auth';
import { getCatalogDatabase } from '../../../lib/catalog-source.mjs';
import { memberAccountsAvailable, readDiscountSettings } from '../../../lib/member-discount-repository.mjs';
import { loadStudioData, StudioHeading, StudioPage } from '../studio';
import { DiscountForm } from './discount-form';

export const metadata = { title: 'Member discount' };

export default async function DiscountPage() {
  await requireAdmin();
  const data = await loadStudioData(async () => {
    const database = getCatalogDatabase();
    if (!database) return null;
    if (!await memberAccountsAvailable(database)) return { available: false };
    return { available: true, settings: await readDiscountSettings(database) };
  });

  return (
    <StudioPage section="discount">
      <StudioHeading title="Member discount" description="Reward customers who create an account. Guests can still check out at full price." />
      {!data ? <p className="studio-state">The discount settings are currently unavailable.</p> :
        !data.available ? <p className="studio-state">Member discounts are unavailable until the accounts migration is applied.</p> :
        <div className="studio-quote-detail"><section className="studio-card"><DiscountForm settings={data.settings} /></section></div>}
    </StudioPage>
  );
}
