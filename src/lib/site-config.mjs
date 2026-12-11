// Public contact details. Set these in Vercel (Project Settings → Environment Variables); anything left empty is hidden.
const clean = (value) => (value ?? '').trim();

export const siteUrl = clean(process.env.NEXT_PUBLIC_SITE_URL) || 'https://lovecrochet-nine.vercel.app';

export function getContact() {
  const phone = clean(process.env.NEXT_PUBLIC_CONTACT_PHONE);
  const whatsapp = clean(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP).replace(/[^\d]/g, '');
  const email = clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL) || 'lovecrochetwearcrochet@gmail.com';
  const instagram = clean(process.env.NEXT_PUBLIC_INSTAGRAM_URL) || 'https://www.instagram.com/lovecrochetwearcrochet/';
  const facebook = clean(process.env.NEXT_PUBLIC_FACEBOOK_URL) || 'https://www.facebook.com/profile.php?id=61597127924196';
  const links = [];
  if (whatsapp) links.push({ label: 'WhatsApp', href: 'https://wa.me/' + whatsapp });
  if (phone) links.push({ label: phone, href: 'tel:' + phone.replace(/[^\d+]/g, '') });
  if (email) links.push({ label: email, href: 'mailto:' + email });
  if (instagram) links.push({ label: 'Instagram', href: instagram, external: true });
  if (facebook) links.push({ label: 'Facebook', href: facebook, external: true });
  return links;
}
