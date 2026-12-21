export function guestField(form, name) {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export function isGuestRequestKey(value) {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

// Accepts Nepali digits and common separators. Returns '' when the number is not valid.
export function guestPhone(form, name) {
  const phone = guestField(form, name).replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/[\s()-]/g, '');
  return /^\+?[0-9]{7,15}$/.test(phone) ? phone : '';
}

export function isEmail(value) {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function readGuestContact(form) {
  const name = guestField(form, 'name');
  const phone = guestPhone(form, 'phone');
  const email = guestField(form, 'email');
  if (!name || name.length > 120) return { error: 'Enter your full name.' };
  if (!phone) return { error: 'Enter a valid contact phone number.' };
  if (email && !isEmail(email)) {
    return { error: 'Enter a valid email address or leave it blank.' };
  }
  return { contact: { name, phone, email } };
}
