import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { Crumbs } from './ui.jsx';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';

export function Directory({ title, crumbs = [], children }) {
  usePageTitle(title);
  return <main className="page sr-directory"><div className="sr-wrap">
    <Crumbs items={[{ label: 'Главная', to: '/showroom' }, ...crumbs, { label: title }]} />
    <h1>{title}</h1>{children}
  </div></main>;
}

export function PageLinks({ items, label }) {
  if (!items.length) return null;
  return <ul className="sr-page-links" aria-label={label}>{items.map(({ to, title, caption }) =>
    <li key={to}><Link to={to}><span>{title}{caption && <small>{caption}</small>}</span><ArrowUpRight size={16} aria-hidden="true" /></Link></li>
  )}</ul>;
}
