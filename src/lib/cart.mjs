function normalizeCart(cart, stock) {
  if (!Array.isArray(cart)) return [];
  const inventory = new Map(stock.map((variant) => [variant.id, variant.stock]));
  const quantities = new Map();

  for (const entry of cart) {
    const available = inventory.get(entry?.variantId);
    if (!available || !Number.isInteger(entry.quantity) || entry.quantity < 1) continue;
    const current = quantities.get(entry.variantId) ?? 0;
    quantities.set(entry.variantId, Math.min(available, current + entry.quantity));
  }

  return Array.from(quantities, ([variantId, quantity]) => ({ variantId, quantity }));
}

export function setCartQuantity(cart, stock, variantId, quantity) {
  const lines = normalizeCart(cart, stock);
  if (!Number.isInteger(quantity)) return lines;
  const position = lines.findIndex((line) => line.variantId === variantId);
  const next = { variantId, quantity };

  if (position === -1) lines.push(next);
  else lines[position] = next;

  return normalizeCart(lines, stock);
}

export function addToCart(cart, stock, variantId, quantity = 1) {
  const lines = normalizeCart(cart, stock);
  if (!Number.isInteger(quantity) || quantity < 1) return lines;
  const current = lines.find((line) => line.variantId === variantId)?.quantity ?? 0;
  return setCartQuantity(lines, stock, variantId, current + quantity);
}

export function cartSummary(cart, stock) {
  const prices = new Map(stock.map((variant) => [variant.id, variant.price]));
  const items = normalizeCart(cart, stock).map((line) => ({
    ...line,
    lineTotal: prices.get(line.variantId) * line.quantity,
  }));

  return {
    units: items.reduce((total, line) => total + line.quantity, 0),
    subtotal: items.reduce((total, line) => total + line.lineTotal, 0),
    items,
  };
}
