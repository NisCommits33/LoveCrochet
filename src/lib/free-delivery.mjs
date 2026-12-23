// Orders whose items come to this much or more, after any member discount, are delivered free by cargo or air.
// The same rule is applied when the order is placed, so the banner, cart and checkout never promise more than the order records.
export const freeDeliveryMinimum = 5000;

export function qualifiesForFreeDelivery(itemsTotal) {
  return Number.isSafeInteger(itemsTotal) && itemsTotal >= freeDeliveryMinimum;
}

// How much more the customer needs to add. 0 once delivery is free.
export function freeDeliveryRemaining(itemsTotal) {
  return Math.max(0, freeDeliveryMinimum - (Number.isSafeInteger(itemsTotal) ? itemsTotal : 0));
}
