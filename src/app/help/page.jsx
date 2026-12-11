import Link from 'next/link';
import { getContact } from '../../lib/site-config.mjs';

export const metadata = {
  title: 'Payment, delivery and returns',
  description: 'How ordering, payment and delivery work at loveCrochet, and how to reach the studio.',
};

export default function HelpPage() {
  const contact = getContact();
  return (
    <section className="container home-section" style={{ maxWidth: 760 }}>
      <h1>Payment, delivery <em>and returns.</em></h1>
      <h2>Payment</h2>
      <p>Nothing is charged online. At checkout you choose cash on delivery, or bank or QR transfer, in which case the studio messages you the transfer details. Custom pieces need a 50% deposit; the balance is paid before dispatch or on delivery.</p>
      <h2>Delivery</h2>
      <p>We deliver across Nepal by cargo and air. After you order, the studio confirms your delivery fee and estimated arrival, then arranges dispatch. Pickup may be available for some locations.</p>
      <h2>Returns and problems</h2>
      <p>If something arrives damaged or isn't what you ordered, contact the studio with your order reference and we will sort it out with you. Made-to-order pieces are made to your measurements, so please confirm details with us before the deposit is paid.</p>
      <h2>Contact the studio</h2>
      {contact.length > 0
        ? <ul>{contact.map((item) => <li key={item.href}><a href={item.href} {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{item.label}</a></li>)}</ul>
        : <p>Send us a message through a <Link href="/custom">custom request</Link>.</p>}
    </section>
  );
}
