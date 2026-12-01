import { Link } from 'react-router';
import { getCategory, getSection } from '../../core/catalog/index.js';
import { isHomeOnlyDemo } from '../../core/demo/demo.js';
import { useNav } from '../../core/layout/nav.js';

const featured = {
  retail: { id: 'museum-equipment', name: 'Музейные витрины', summary: 'Музейные витрины, оборудование для аптек и торговые островки' },
  metal: { id: 'workbenches', name: 'Металлические верстаки' },
};

export function useShowroomNav() {
  const { items, directions } = useNav();
  return { items, directions: directions.map(direction => {
    const feature = featured[direction.id];
    const category = feature && getCategory(feature.id);
    const parent = category && direction.sections.find(s => s.id === category.sectionId);
    const sections = direction.sections.map(section => ({ ...section, sourceUrl: getSection(direction.id, section.id)?.sourceUrl }));
    if (!parent) return { ...direction, sections };
    const shortcut = { id: category.id, name: feature.name, count: category.count, sourceUrl: category.sourceUrl, to: parent.to + '/' + category.slug };
    return {
      ...direction,
      summary: feature.summary ?? direction.summary,
      sections: direction.id === 'metal' ? [...sections, shortcut] : [shortcut, ...sections],
    };
  }) };
}

export const homeSections = { projects: 'sr-projects-title', about: 'sr-cycle-title', contacts: 'sr-offices', solutions: 'sr-industries-title', catalog: 'sr-bento-title' };

export function SectionLink({ to, targetId, onClick, children, ...props }) {
  if (!isHomeOnlyDemo()) return <Link to={to} onClick={onClick} {...props}>{children}</Link>;
  return <a href={'#' + targetId} {...props} onClick={event => {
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

export function CatalogEntryLink({ entry, children, ...props }) {
  if (isHomeOnlyDemo() && entry.sourceUrl) {
    return <a href={entry.sourceUrl} target="_blank" rel="noreferrer" {...props}>{children}</a>;
  }
  return <Link to={entry.to} {...props}>{children}</Link>;
}
