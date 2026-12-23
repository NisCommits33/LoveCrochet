import { formatPrice } from './catalog.mjs';
import { deliveryMethods } from './delivery-quote.mjs';
import { paymentMethods } from './order.mjs';
import { escapeHtml, sendMail } from './mailer.mjs';
import { getContact, siteUrl } from './site-config.mjs';

const variantLabel = (item) => [item.colorName, item.size].filter(Boolean).join(', ');

// kind: 'received' (right after checkout) or 'confirmed' (staff confirmed, delivery fee known).
export function buildOrderEmail(kind, order) {
  const items = order.items ?? [];
  const subtotal = Number(order.subtotal);
  const discount = Number(order.discount) || 0;
  const fee = order.delivery_fee == null ? null : Number(order.delivery_fee);
  const total = subtotal - discount + (fee ?? 0);
  const confirmed = kind === 'confirmed';
  // Free delivery is known as soon as the order is placed; any other fee only once staff confirm it.
  const free = fee === 0;
  const feeKnown = free || (confirmed && fee != null);
  const subject = (confirmed ? 'Your loveCrochet order is confirmed · ' : 'We received your loveCrochet order · ') + order.reference;
  const madeLater = items.some((item) => item.madeToOrder)
    ? ' Your made-to-order pieces are made after you order, and we will message you with the expected delivery date.'
    : '';
  const intro = (confirmed
    ? 'Good news, your order is confirmed. Here are the details.'
    : free
      ? 'Thank you for your order. It qualifies for free delivery. The studio will contact you to arrange dispatch.'
      : 'Thank you for your order. The studio will contact you to confirm your delivery fee and arrange dispatch.') + madeLater;
  const feeLine = free ? 'Free' : feeKnown ? formatPrice(fee) : 'Confirmed by the studio';
  const totalLine = feeKnown ? formatPrice(total) : formatPrice(subtotal - discount) + ' + delivery';
  const payNote = order.payment_method === 'transfer'
    ? 'The studio will message you bank or QR transfer details. Unpaid transfer orders are released after 24 hours.'
    : 'Pay in cash when your order arrives.';
  const contact = getContact().find((link) => link.href.startsWith('mailto:'))?.label;
  const rows = items.map((item) => ({ name: item.productName, variant: variantLabel(item), quantity: item.quantity, line: formatPrice(item.price * item.quantity) }));

  const gift = order.gift;
  const giftLines = gift ? [
    ...(gift.recipient ? ['For: ' + gift.recipient.name + ', ' + gift.recipient.phone] : []),
    'Gift wrapping: ' + (gift.wrap ? 'Yes' : 'No'),
    ...(gift.note ? ['Note: ' + gift.note] : []),
  ] : [];

  const text = [
    'Hi ' + order.customer_name + ',', '', intro, '',
    'Order ' + order.reference,
    ...rows.map((r) => '- ' + r.name + (r.variant ? ' (' + r.variant + ')' : '') + ' x ' + r.quantity + ': ' + r.line),
    '', 'Items: ' + formatPrice(subtotal),
    ...(discount ? ['Member discount: -' + formatPrice(discount)] : []),
    'Delivery fee: ' + feeLine, 'Total: ' + totalLine, '',
    'Deliver to: ' + (order.address ? order.address + ', ' : '') + order.city + ', ' + order.district + ' (' + (deliveryMethods[order.method] ?? order.method) + ')',
    'Payment: ' + (paymentMethods[order.payment_method] ?? order.payment_method), payNote,
    ...(gift ? ['', 'This is a gift', ...giftLines] : []), '',
    'Damaged or wrong item? Tell us within 7 days: ' + siteUrl + '/help#returns',
    ...(contact ? ['Questions? Reply to this email or write to ' + contact + '.'] : []), '', 'loveCrochet',
  ].join('\n');

  const html = '<div style="font-family:Arial,sans-serif;color:#291727;max-width:560px;margin:0 auto">'
    + '<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px">' + (confirmed ? 'Your order is confirmed' : 'We received your order') + '</h1>'
    + '<p>Hi ' + escapeHtml(order.customer_name) + ',</p><p>' + escapeHtml(intro) + '</p>'
    + '<p style="margin:0 0 8px"><strong>Order ' + escapeHtml(order.reference) + '</strong></p>'
    + '<table style="width:100%;border-collapse:collapse;font-size:14px">'
    + rows.map((r) => '<tr><td style="padding:6px 0;border-bottom:1px solid #e1d4da">' + escapeHtml(r.name) + (r.variant ? '<br><span style="color:#65535d">' + escapeHtml(r.variant) + '</span>' : '') + '</td><td style="padding:6px 8px;border-bottom:1px solid #e1d4da">× ' + r.quantity + '</td><td style="padding:6px 0;border-bottom:1px solid #e1d4da;text-align:right">' + escapeHtml(r.line) + '</td></tr>').join('')
    + '</table><p style="font-size:14px;line-height:1.7">Items: ' + formatPrice(subtotal)
    + (discount ? '<br>Member discount: −' + formatPrice(discount) : '')
    + '<br>Delivery fee: ' + escapeHtml(feeLine) + '<br><strong>Total: ' + escapeHtml(totalLine) + '</strong></p>'
    + '<p style="font-size:14px;line-height:1.7"><strong>Deliver to</strong><br>' + escapeHtml((order.address ? order.address + ', ' : '') + order.city + ', ' + order.district) + ' · ' + escapeHtml(deliveryMethods[order.method] ?? order.method)
    + '<br><strong>Payment</strong><br>' + escapeHtml(paymentMethods[order.payment_method] ?? order.payment_method) + '. ' + escapeHtml(payNote) + '</p>'
    + (gift ? '<p style="font-size:14px;line-height:1.7"><strong>This is a gift</strong><br>' + giftLines.map((line) => escapeHtml(line).replace(/\n/g, '<br>')).join('<br>') + '</p>' : '')
    + '<p style="font-size:13px;color:#65535d">Damaged or wrong item? Tell us within 7 days. <a href="' + escapeHtml(siteUrl) + '/help#returns" style="color:#68264f">Returns and refunds</a>'
    + (contact ? '<br>Questions? Reply to this email or write to ' + escapeHtml(contact) + '.' : '') + '</p></div>';
  return { subject, text, html };
}

// Never throws: a failed email must not undo an order.
export async function sendOrderEmail(kind, order) {
  if (!order?.email) return;
  try {
    await sendMail({ to: order.email, ...buildOrderEmail(kind, order) });
  } catch (error) {
    console.error('Order email could not be sent', error.code ?? '');
  }
}
