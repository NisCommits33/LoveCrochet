import { formatPrice } from '../lib/catalog.mjs';
import { freeDeliveryMinimum, freeDeliveryRemaining } from '../lib/free-delivery.mjs';

// itemsTotal: what the items cost after any member discount, the amount the free-delivery rule checks.
export function FreeDeliveryProgress({ itemsTotal }) {
  const remaining = freeDeliveryRemaining(itemsTotal);
  const reached = remaining === 0;
  return (
    <div className="free-delivery" data-reached={reached}>
      <p aria-live="polite">
        {reached
          ? <><strong>Free delivery</strong> on this order</>
          : <>Add <strong>{formatPrice(remaining)}</strong> more for free delivery</>}
      </p>
      <div className="free-delivery-track" aria-hidden="true">
        <span style={{ width: Math.round(Math.min(1, (freeDeliveryMinimum - remaining) / freeDeliveryMinimum) * 100) + '%' }} />
      </div>
    </div>
  );
}
