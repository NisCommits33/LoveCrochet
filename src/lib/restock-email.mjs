import { formatPrice } from './catalog.mjs';
import { escapeHtml, isMailConfigured, sendMail } from './mailer.mjs';
import { claimRestockRequest, returnRestockRequest, shopExtrasAvailable } from './restock-repository.mjs';
import { siteUrl } from './site-config.mjs';

const batchSize = 40;

export function buildRestockEmail(row) {
  const variant = row.color_name + ', ' + row.size_name;
  const link = siteUrl + '/products/' + row.slug;
  const note = 'You asked us to tell you when this piece was back. This is the only email we will send about it, and we have removed your address from the list.';
  const hurry = 'Pieces are made by hand in small numbers and we cannot hold one for you.';
  return {
    subject: row.name + ' is back in stock · loveCrochet',
    text: ['Good news,', '', row.name + ' (' + variant + ') is back in stock at ' + formatPrice(row.price) + '.', hurry, '', link, '', note, '', 'loveCrochet'].join('\n'),
    html: '<div style="font-family:Arial,sans-serif;color:#291727;max-width:560px;margin:0 auto">'
      + '<h1 style="font-family:Georgia,serif;font-weight:400;font-size:26px">' + escapeHtml(row.name) + ' is back</h1>'
      + '<p>' + escapeHtml(variant) + ' · <strong>' + escapeHtml(formatPrice(row.price)) + '</strong></p><p>' + hurry + '</p>'
      + '<p><a href="' + escapeHtml(link) + '" style="display:inline-block;padding:12px 22px;border-radius:26px;background:#68264f;color:#fffcf9;text-decoration:none">See this piece</a></p>'
      + '<p style="font-size:13px;color:#65535d">' + note + '</p></div>',
  };
}

// Emails everyone waiting for something that is in stock again. Never throws, so it cannot undo a staff save.
// Requests are claimed one at a time: if the run is cut short, the rest wait for the next stock change.
export async function sendRestockEmails(database, send = sendMail, configured = isMailConfigured()) {
  let sent = 0;
  try {
    if (!configured || !await shopExtrasAvailable(database)) return sent;
    while (sent < batchSize) {
      const row = await claimRestockRequest(database);
      if (!row) break;
      try {
        await send({ to: row.email, ...buildRestockEmail(row) });
        sent += 1;
      } catch (error) {
        // An address the mail server refuses would block everyone behind it, so it is dropped.
        if (/\b5\.1\.\d/.test(error.response ?? '')) continue;
        await returnRestockRequest(database, row);
        throw error;
      }
    }
  } catch (error) {
    console.error('Restock emails could not be sent', error.code ?? '');
  }
  return sent;
}
