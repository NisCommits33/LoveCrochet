import nodemailer from 'nodemailer';

let transport;

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function isMailConfigured() {
  return Boolean(process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim());
}

// Sends through Gmail SMTP. Without GMAIL_USER and GMAIL_APP_PASSWORD it does nothing, so local and preview runs stay quiet.
export async function sendMail({ to, subject, text, html }) {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!user || !pass || !to) return false;
  transport ??= nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  await transport.sendMail({ from: '"loveCrochet" <' + user + '>', to, replyTo: user, subject, text, html });
  return true;
}
