import { Link, useLocation } from 'react-router';
import { getCategory, getSection, museumProducts, museumRouteFor, museumSectionPath } from '../../core/catalog/index.js';
import { DEMO_REQUEST_ID, isHomeOnlyDemo, isShowroomPreview } from '../../core/demo/demo.js';
import { showroomCatalogAt, showroomRouteFor } from '../../core/catalog/showroom.js';
import { useNav } from '../../core/layout/nav.js';

export const catalogUrl = 'https://dvk-style.ru/catalog/';
export const clientAnchor = client => client.logo && 'client-' + client.logo.base.split('/').pop();

export function clientLink(client) {
  const { sourceUrl } = client;
  if (isShowroomPreview() && sourceUrl && new URL(sourceUrl).pathname === '/company/') {
    return { to: '/showroom/company/partners_and_clients/#' + clientAnchor(client) };
  }
  return { sourceUrl };
}

export const museumShowcases = {
  id: 'museum-equipment', name: 'Музейные витрины',
  sourceUrl: new URL(museumSectionPath, catalogUrl).href,
  count: isShowroomPreview() ? showroomCatalogAt(museumSectionPath).count : museumProducts.length,
};

export function useShowroomNav() {
  const { items, directions } = useNav();
  return { items, directions: directions.map(direction => {
    const sections = direction.sections.map(section => {
      const sourceUrl = getSection(direction.id, section.id)?.sourceUrl;
      const folder = sourceUrl && showroomCatalogAt(new URL(sourceUrl).pathname);
      return { ...section, name: folder?.name ?? section.name, sourceUrl };
    });
    function categoryEntry(id, name) {
      const category = getCategory(id);
      const parent = sections.find(s => s.id === category.sectionId);
      return { ...category, name: name ?? category.name, to: parent.to + '/' + category.slug };
    }
    if (direction.id === 'retail') return { ...direction,
      summary: 'Музейные витрины, торговое оборудование и торговые островки',
      sections: [museumShowcases, ...sections],
    };
    if (direction.id === 'landscape') sections.push(categoryEntry('play-towns'));
    if (direction.id === 'metal') sections.push(categoryEntry('workbenches', 'Металлические верстаки'));
    return { ...direction, sections };
  }) };
}

export const homeSections = { projects: 'sr-projects-title', about: 'sr-cycle-title', contacts: 'sr-offices', solutions: 'sr-industries-title', catalog: 'sr-bento-title' };

export function SectionLink({ to, targetId, onClick, children, ...props }) {
  const { pathname } = useLocation();
  const onHome = pathname.replace(/\/$/, '') === '/showroom';
  if (isShowroomPreview() && !onHome && targetId === DEMO_REQUEST_ID) {
    return <Link to={'/showroom#' + targetId} onClick={onClick} {...props}>{children}</Link>;
  }
  if (isHomeOnlyDemo() && !onHome) {
    return <Link to={'/showroom#' + targetId} onClick={onClick} {...props}>{children}</Link>;
  }
  const sameSection = onHome && (targetId === DEMO_REQUEST_ID || to === '/showroom#' + targetId);
  if (!isHomeOnlyDemo() && !sameSection) return <Link to={to} onClick={onClick} {...props}>{children}</Link>;
  return <a href={(isShowroomPreview() ? '#/showroom#' : '#') + targetId} {...props} onClick={event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const inDialog = event.currentTarget.closest('dialog[open], [aria-modal="true"]');
    onClick?.(event);
    function revealSection() {
      const target = document.getElementById(targetId);
      if (!target) return;
      target.scrollIntoView({ block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
    // Сначала диалог закрывается и возвращает фокус кнопке меню, затем фокус переходит к разделу.
    if (inDialog) requestAnimationFrame(revealSection);
    else revealSection();
  }}>{children}</a>;
}

export function SiteLink({ to, sourceUrl, children, ...props }) {
  if (isShowroomPreview()) {
    const specific = to && (to.startsWith('/showroom/projects/') || to.startsWith('/showroom/solutions/'));
    const target = specific ? to : showroomRouteFor(sourceUrl) ?? museumRouteFor(sourceUrl) ?? to;
    if (target) return <Link to={target} {...props}>{children}</Link>;
  }
  const museumRoute = museumRouteFor(sourceUrl);
  if (museumRoute) return <Link to={museumRoute} {...props}>{children}</Link>;
  if (sourceUrl && (isHomeOnlyDemo() || !to)) {
    return <a href={sourceUrl} target="_blank" rel="noreferrer" {...props}>{children}</a>;
  }
  return <Link to={to} {...props}>{children}</Link>;
}

export function CatalogEntryLink({ entry, ...props }) {
  return <SiteLink to={entry.to} sourceUrl={entry.sourceUrl} {...props} />;
}
