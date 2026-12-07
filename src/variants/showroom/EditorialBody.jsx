import { createElement } from 'react';
import { Link } from 'react-router';
import { museumRouteFor } from '../../core/catalog/museum.js';
import { showroomRouteFor } from '../../core/catalog/showroom.js';
import { asset } from '../../lib/base-url.js';

const elements = new Set(['p', 'div', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'blockquote', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption']);

function renderNode(node, key) {
  if (typeof node === 'string') return node;
  const [type, ...parts] = node;
  if (type === 'img') {
    const [file, width, height, alt] = parts;
    return <img key={key} src={asset('images/editorial/' + file)} width={width} height={height} alt={alt} loading="lazy" decoding="async" />;
  }
  if (type === 'a') {
    const [href, ...label] = parts;
    const local = showroomRouteFor(href) ?? museumRouteFor(href);
    if (local) return <Link key={key} to={local}>{label.map(renderNode)}</Link>;
    return <a key={key} href={href}>{label.map(renderNode)}</a>;
  }
  if (type === 'br') return <br key={key} />;
  if (type === 'table') return <div key={key} className="sr-article-table"><table>{parts.map(renderNode)}</table></div>;
  if (elements.has(type)) return createElement(type, { key }, parts.map(renderNode));
  return null;
}

export function EditorialBody({ nodes }) {
  return <article className="sr-editorial">{nodes.map(renderNode)}</article>;
}
