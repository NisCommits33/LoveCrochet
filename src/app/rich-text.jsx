import { Fragment } from 'react';
import { parseRichText } from '../lib/rich-text.mjs';

const Parts = ({ parts }) => parts.map((part, index) => (part.bold ? <strong key={index}>{part.text}</strong> : <Fragment key={index}>{part.text}</Fragment>));

// Renders a product description with its paragraphs, bullets and bold words. See lib/rich-text.mjs for the rules.
export function RichText({ value, className }) {
  const blocks = parseRichText(value);
  if (!blocks.length) return null;
  return (
    <div className={className}>
      {blocks.map((block, index) => block.type === 'ul' ? (
        <ul key={index}>{block.items.map((parts, item) => <li key={item}><Parts parts={parts} /></li>)}</ul>
      ) : (
        <p key={index}>{block.lines.map((parts, line) => <Fragment key={line}>{line > 0 && <br />}<Parts parts={parts} /></Fragment>)}</p>
      ))}
    </div>
  );
}
