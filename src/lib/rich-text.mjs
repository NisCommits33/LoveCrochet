// The small amount of formatting staff can use in a product description:
// a blank line starts a new paragraph, "- " or "• " at the start of a line makes a bullet, and **words** are bold.
// Everything else is plain text, so nothing a staff member types can become HTML.

const bullet = /^\s*[-•*]\s+/;

// Splits one line into plain and bold parts. An unmatched ** is left as typed.
export function inlineParts(line) {
  const parts = [];
  let rest = line;
  for (;;) {
    const start = rest.indexOf('**');
    const end = start === -1 ? -1 : rest.indexOf('**', start + 2);
    if (start === -1 || end === -1 || end === start + 2) {
      if (rest) parts.push({ text: rest });
      return parts;
    }
    if (start > 0) parts.push({ text: rest.slice(0, start) });
    parts.push({ text: rest.slice(start + 2, end), bold: true });
    rest = rest.slice(end + 2);
  }
}

// Returns blocks: { type: 'p', lines: [parts…] } or { type: 'ul', items: [parts…] }.
export function parseRichText(value) {
  const blocks = [];
  const text = (value ?? '').replace(/\r\n?/g, '\n').trim();
  if (!text) return blocks;
  for (const chunk of text.split(/\n\s*\n/)) {
    let paragraph = null;
    let list = null;
    for (const raw of chunk.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (bullet.test(line)) {
        paragraph = null;
        if (!list) blocks.push(list = { type: 'ul', items: [] });
        list.items.push(inlineParts(line.replace(bullet, '')));
      } else {
        list = null;
        if (!paragraph) blocks.push(paragraph = { type: 'p', lines: [] });
        paragraph.lines.push(inlineParts(line));
      }
    }
  }
  return blocks;
}

// The same text without formatting marks, for search results, link previews and short summaries.
export function plainText(value) {
  return parseRichText(value)
    .map((block) => (block.type === 'p' ? block.lines : block.items).map((parts) => parts.map((part) => part.text).join('')).join(' '))
    .join(' ');
}

// The first paragraph only, as plain text.
export function firstParagraph(value) {
  const [block] = parseRichText(value);
  if (!block) return '';
  return (block.type === 'p' ? block.lines : block.items).map((parts) => parts.map((part) => part.text).join('')).join(' ');
}
