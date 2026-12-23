'use client';

import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useToast } from './toast';
import { addToCart, cartSummary, setCartQuantity } from '../lib/cart.mjs';
import { formatPrice } from '../lib/catalog.mjs';
import { FreeDeliveryProgress } from './free-delivery-progress';

const CartContext = createContext(null);
export function useStorefrontCart() {
  return useContext(CartContext);
}

export function CartProvider({ children, inventory: initialInventory, cartNamespace }) {
  const [cart, setCart] = useState(null);
  const [inventory, setInventory] = useState(initialInventory);
  const storageKey = 'lovecrochet-' + cartNamespace + '-cart';
  useEffect(() => {
    let storedCart = [];
    try {
      storedCart = JSON.parse(window.localStorage.getItem(storageKey) ?? '[]');
    } catch {
      // Cart remains usable when browser storage is disabled or has invalid data.
    }
    setCart(Array.isArray(storedCart) ? storedCart : []);
  }, [storageKey]);

  useEffect(() => {
    if (cart === null) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // The current session can still manage its cart.
    }
  }, [cart, storageKey]);

  return (
    <CartContext.Provider value={{ cart, setCart, setInventory, summary: cartSummary(cart, inventory) }}>
      {children}
    </CartContext.Provider>
  );
}

export function CartBadge({ onNavigate }) {
  const { summary } = useContext(CartContext);
  const itemCount = summary.units === 1 ? '1 item' : summary.units + ' items';
  return (
    <Link className="header-bag" href="/cart" aria-label={'Shopping bag, ' + itemCount} onClick={onNavigate}>
      <ShoppingBag aria-hidden="true" size={18} strokeWidth={1.55} />
      <span className="bag-count" aria-hidden="true">{summary.units}</span>
    </Link>
  );
}

function QuantityControl({ quantity, maximum, label, onChange }) {
  const toast = useToast();
  const atMaximum = quantity >= maximum;
  return (
    <div className="quantity-control" role="group" aria-label={label}>
      <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => onChange(-1)}>
        <Minus size={15} aria-hidden="true" />
      </button>
      <output aria-label="Quantity">{quantity}</output>
      <button type="button" aria-label="Increase quantity" aria-disabled={atMaximum} onClick={() => {
        if (atMaximum) toast.warning(maximum === 1 ? 'Only 1 available' : 'Only ' + maximum + ' available');
        else onChange(1);
      }}>
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

// Keeps the price and Add to bag at the bottom of a phone screen once the main button has scrolled up out of view.
function useBuyBar(target) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);
  return visible;
}

// guide sits beside the size choice; restock is the sign-up form component for a sold-out option.
// madeToOrder: the piece is made after the order, in about leadDays days, so it is never out of stock.
// productName labels the buy bar that follows the shopper down the page.
export function VariantPicker({ variants, inventory, guide, restock: RestockForm, madeToOrder = false, leadDays = null, productName = '' }) {
  const { cart, setCart, setInventory } = useContext(CartContext);
  const summary = cartSummary(cart, inventory);
  useEffect(() => setInventory(inventory), [inventory, setInventory]);
  const [variantId, selectVariant] = useState(variants.find((variant) => variant.stock > 0)?.id ?? variants[0].id);
  const [requested, setRequested] = useState(1);
  const toast = useToast();
  const variant = variants.find((item) => item.id === variantId);
  const quantityInCart = summary.items.find((line) => line.variantId === variantId)?.quantity ?? 0;
  const remaining = variant.stock - quantityInCart;
  const quantity = Math.min(requested, Math.max(remaining, 1));
  const canAdd = cart !== null && remaining > 0;
  const buyRow = useRef(null);
  const showBar = useBuyBar(buyRow);
  const buttonLabel = variant.stock === 0 ? 'Out of stock' : quantityInCart >= variant.stock ? (madeToOrder ? 'Most we can make in one order' : 'All available units in bag') : 'Add to bag';
  const add = () => {
    setCart((current) => addToCart(current, inventory, variantId, quantity));
    setRequested(1);
    toast.success('Added to your bag', { action: { label: 'View bag', href: '/cart' } });
  };

  return (
    <section className="variant-panel" aria-labelledby="stocked-heading">
      <h2 id="stocked-heading">{madeToOrder ? 'Made to order' : 'Ready to ship'}</h2>
      <label htmlFor="product-variant">Color and size</label>
      <select id="product-variant" value={variantId} onChange={(event) => {
        selectVariant(event.target.value);
        setRequested(1);
      }}>
        {variants.map((option) => (
          <option key={option.id} value={option.id}>{option.colorName} · {option.size}{option.stock === 0 ? ' (out of stock)' : ''}</option>
        ))}
      </select>
      {guide}
      <p aria-live="polite" className="variant-price">
        <strong>{formatPrice(variant.price)}</strong>
        {madeToOrder ? <span className="availability availability-made">{leadDays ? 'Made in about ' + leadDays + (leadDays === 1 ? ' day' : ' days') : 'Made for you'}</span> : (
          <span className={'availability' + (variant.stock ? ' availability-in-stock' : '')}>
            {variant.stock ? 'In stock' : 'Out of stock'}
          </span>
        )}
      </p>
      <div className="product-buy-row" ref={buyRow}>
        {canAdd && <QuantityControl quantity={quantity} maximum={remaining} label="Purchase quantity"
          onChange={(delta) => setRequested(Math.max(1, Math.min(remaining, quantity + delta)))} />}
        <button className="button" type="button" disabled={!canAdd} onClick={add}>{buttonLabel}</button>
      </div>
      {/* Left out when every option is sold out: a bar that can only say "Out of stock" is in the way. */}
      {variants.some((option) => option.stock > 0) && <div className="buy-bar" data-visible={showBar} inert={!showBar} aria-hidden={!showBar}>
        <div className="buy-bar-copy">
          <span className="buy-bar-name">{productName}</span>
          <span className="buy-bar-option">{variant.colorName} · {variant.size} · <strong>{formatPrice(variant.price)}</strong></span>
        </div>
        <button className="button" type="button" disabled={!canAdd} onClick={add}>{canAdd ? 'Add to bag' : buttonLabel}</button>
      </div>}
      {RestockForm && variant.stock === 0 && <RestockForm key={variant.id} variant={variant} />}
    </section>
  );
}

export function CartPageContents({ inventory, images }) {
  const { cart, setCart, setInventory } = useContext(CartContext);
  const toast = useToast();
  const summary = cartSummary(cart, inventory);
  useEffect(() => setInventory(inventory), [inventory, setInventory]);
  const notifiedStale = useRef(false);
  useEffect(() => {
    if (cart === null || notifiedStale.current || inventory.length === 0) return;
    const stored = cart.reduce((total, line) => total + (Number.isInteger(line?.quantity) ? line.quantity : 0), 0);
    if (stored !== summary.units) {
      notifiedStale.current = true;
      toast.warning('Some items in your bag changed or are no longer available.');
    }
  }, [cart, inventory, summary.units, toast]);
  const variantsById = new Map(inventory.map((variant) => [variant.id, variant]));
  if (cart === null) return <p role="status">Loading your cart…</p>;
  if (summary.items.length === 0) {
    return (
      <section className="empty">
        <p>Your bag is empty.</p>
        <Link className="button" href="/products">Explore the collection <ArrowRight aria-hidden="true" size={16} /></Link>
      </section>
    );
  }

  return (
    <div className="cart-layout">
      <ul className="cart-lines">
        {summary.items.map((line) => {
          const variant = variantsById.get(line.variantId);
          const productLink = '/products/' + variant.productSlug;
          const image = images[variant.productSlug];
          return (
            <li key={line.variantId} className="cart-line">
              <div className="cart-thumb">
                {image && <img src={image.url} alt="" loading="lazy" />}
              </div>
              <div className="cart-line-copy">
                <h2><Link href={productLink}>{variant.productName}</Link></h2>
                <p>{variant.colorName} · {variant.size}{variant.madeToOrder ? ' · Made to order' : ''}</p>
                <QuantityControl quantity={line.quantity} maximum={variant.stock} label={'Quantity for ' + variant.productName + ' in ' + variant.colorName}
                  onChange={(delta) => setCart((current) => {
                    const currentQuantity = current.find((item) => item.variantId === line.variantId)?.quantity;
                    return currentQuantity ? setCartQuantity(current, inventory, line.variantId, Math.max(1, currentQuantity + delta)) : current;
                  })} />
                <button className="text-button" type="button" onClick={() => {
                  setCart((current) => setCartQuantity(current, inventory, line.variantId, 0));
                  toast.info('Removed ' + variant.productName, { action: { label: 'Undo', onClick: () => setCart((current) => addToCart(current, inventory, line.variantId, line.quantity)) } });
                }}>Remove <span className="visually-hidden">{variant.productName} in {variant.colorName}</span></button>
              </div>
              <strong>{formatPrice(line.lineTotal)}</strong>
            </li>
          );
        })}
      </ul>
      <aside className="cart-summary" aria-label="Order summary">
        <h2>Order summary</h2>
        <p aria-live="polite">Subtotal <strong>{formatPrice(summary.subtotal)}</strong></p>
        <FreeDeliveryProgress itemsTotal={summary.subtotal} />
        <p className="small">Delivery is by cargo or air. Unless it is free, the studio confirms the fee after you order.</p>
        <Link className="button checkout-next" href="/checkout">Continue to checkout <ArrowRight aria-hidden="true" size={16} /></Link>
        <Link className="text-link" href="/products">Continue shopping <ArrowRight aria-hidden="true" size={16} /></Link>
      </aside>
    </div>
  );
}
