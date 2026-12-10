export function guestField(form, name) {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export function isGuestRequestKey(value) {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

export function readGuestContact(form) {
  const name = guestField(form, 'name');
  const phone = guestField(form, 'phone').replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/[\s()-]/g, '');
  const email = guestField(form, 'email');
  if (!name || name.length > 120) return { error: 'Enter your full name.' };
  if (!/^\+?[0-9]{7,15}$/.test(phone)) return { error: 'Enter a valid contact phone number.' };
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { error: 'Enter a valid email address or leave it blank.' };
  }
  return { contact: { name, phone, email } };
}
