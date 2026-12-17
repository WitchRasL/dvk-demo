import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { Crumbs } from './ui.jsx';
import { usePageTitle } from '../../core/pages/parts/usePageTitle.js';

export function Directory({ title, subtitle, crumbs = [], reading = false, layout, visual, wideCover, dateLine, children }) {
  usePageTitle(title);
  const trail = <Crumbs items={[{ label: 'Главная', to: '/showroom' }, ...crumbs, { label: title }]} />;
  if (!reading) return <main className="page sr-directory"><div className="sr-wrap">
    {trail}<h1>{title}</h1>{children}
  </div></main>;

  return <main className="page sr-directory">
    <div className="sr-reading" data-layout={layout}>
      {trail}
      <header className="sr-reading-head" data-illustrated={visual ? true : undefined} data-wide-cover={wideCover || undefined}>
        <div>{dateLine}<h1>{title}</h1>{subtitle && <p className="sr-reading-subtitle">{subtitle}</p>}</div>
        {visual && <figure className="sr-reading-cover">{visual}</figure>}
      </header>
      <div className="sr-reading-body">{children}</div>
    </div>
  </main>;
}

export function PageLinks({ items, label }) {
  if (!items.length) return null;
  return <ul className="sr-page-links" aria-label={label}>{items.map(({ to, title, caption }) =>
    <li key={to}><Link to={to}><span>{title}{caption && <small>{caption}</small>}</span><ArrowUpRight size={16} aria-hidden="true" /></Link></li>
  )}</ul>;
}
