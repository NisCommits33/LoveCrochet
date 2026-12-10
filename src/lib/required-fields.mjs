// Pure helpers for required-field toast and inline messages.

export function fieldLabel(text, fallback = 'This field') {
  const cleaned = String(text ?? '').replace(/\((optional|required)\)/gi, '').replace(/\s+/g, ' ').trim();
  return cleaned || fallback;
}

export function fieldProblem(label, { valueMissing = false, message = '' } = {}) {
  if (valueMissing) return label + ' is required';
  return message ? label + ': ' + message : label + ' needs attention';
}

export function summaryMessage(labels) {
  const unique = [...new Set(labels)];
  if (unique.length === 0) return '';
  if (unique.length === 1) return 'Please complete: ' + unique[0];
  if (unique.length <= 3) return 'Please complete: ' + unique.join(', ');
  return 'Please complete: ' + unique.slice(0, 3).join(', ') + ' and ' + (unique.length - 3) + ' more';
}
