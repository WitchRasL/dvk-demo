import { createElement } from 'react';
import { CreditCard, Landmark, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { museumRouteFor } from '../../core/catalog/museum.js';
import { showroomRouteFor } from '../../core/catalog/showroom.js';
import { pageSeo } from '../../core/catalog/showroom-seo.js';
import { ImageLink } from './ImageViewer.jsx';
import { asset } from '../../lib/base-url.js';

const elements = new Set(['p', 'div', 'section', 'h2', 'h3', 'ul', 'ol', 'li', 'strong', 'em', 'blockquote', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption']);

const paymentIcons = { cash: Wallet, transfer: Landmark, card: CreditCard };

export function EditorialImage({ photo, lead = false, pagePath }) {
  const [file, width, height, caption, small, originalTitle] = photo;
  const meta = pagePath && pageSeo(pagePath);
  const alt = (lead ? meta?.alt : meta?.previewAlt) || caption;
  const title = (lead ? meta?.imageTitle : meta?.previewTitle) || originalTitle;
  const srcSet = small && asset(small[0]) + ' ' + small[1] + 'w, ' + asset(file) + ' ' + width + 'w';
  const sizes = lead ? '(min-width: 82rem) 38rem, (min-width: 54rem) 47vw, 94vw' : '(min-width: 54rem) 49rem, 94vw';
  return <img src={asset(file)} srcSet={srcSet} sizes={small ? sizes : undefined}
    width={width} height={height} alt={alt} title={title || undefined} loading={lead ? 'eager' : 'lazy'} decoding="async" />;
}

function renderNode(node, key) {
  if (typeof node === 'string') return node;
  const [type, ...parts] = node;
  if (type === 'img') return <EditorialImage key={key} photo={parts} />;
  if (type === 'zoom') return <ImageLink key={key} href={asset(parts[0])} back="К статье">{parts.slice(1).map(renderNode)}</ImageLink>;
  if (type === 'payment-icon') {
    const Icon = paymentIcons[parts[0]];
    return Icon ? <Icon key={key} className="sr-payment-icon" aria-hidden="true" size={26} strokeWidth={1.6} /> : null;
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
