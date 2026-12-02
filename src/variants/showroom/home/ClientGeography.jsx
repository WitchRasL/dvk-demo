import { useState } from 'react';
import { ArrowUpRight, Expand } from 'lucide-react';
import { getProject } from '../../../core/catalog/index.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { asset } from '../../../lib/base-url.js';
import { imageSrc } from '../../../lib/images.js';
import { SiteLink } from '../navigation.jsx';
import { SectionHeading } from '../ui.jsx';

const mapImage = asset('media/showroom/client-map.webp');
// Проценты по проекции картографической подложки. Названия городов и ссылки берём из проектов.
const locations = [
  { slug: 'duty-free-spb', x: 18.494, y: 27.811 },
  { slug: 'playground-moscow', x: 16.377, y: 40.520 },
  { slug: 'perfume-balashikha', x: 16.559, y: 40.824 },
  { slug: 'museum-bryansk', x: 12.282, y: 39.832 },
  { slug: 'playground-voronezh', x: 12.649, y: 47.740 },
  { slug: 'shoes-perm', x: 27.449, y: 54.536 },
  { slug: 'pharmacy-vladivostok', x: 86.018, y: 93.676 },
].map(point => ({ ...point, project: getProject(point.slug) }));

export function ClientGeography() {
  const { id } = useVariant();
  const [selected, setSelected] = useState(locations[0]);
  const { project, x, y } = selected;
  return (
    <section className="sr-geography sr-wrap" aria-labelledby="sr-geography-title">
      <SectionHeading id="sr-geography-title" title={<>География наших <em>заказчиков</em></>} />
      <div className="sr-geo-layout">
        <figure className="sr-geo-figure">
          <div className="sr-geo-map">
            <img src={mapImage} width="1610" height="904" loading="lazy" decoding="async"
              alt="Карта заказчиков ДВК Стиль. Больше всего отметок в европейской части России, отдельные отметки есть в Сибири и на Дальнем Востоке." />
            <span className="sr-geo-pin" aria-hidden="true" data-west-label={x > 65 || undefined}
              style={{ left: x + '%', top: y + '%' }}><span>{project.city}</span></span>
            <a className="sr-geo-expand" href={mapImage} target="_blank" rel="noreferrer" aria-label="Открыть карту крупнее">
              <Expand size={18} aria-hidden="true" />
            </a>
          </div>
          <figcaption className="sr-geo-caption">
            <span>Светлые точки — отметки с рабочей карты ДВК Стиль. Их расположение приблизительное.</span>
            <details><summary>Источники карты</summary><span>Границы регионов — <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>. Координаты городов — <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>).</span></details>
          </figcaption>
        </figure>
        <div className="sr-geo-projects">
          <h3>Проекты по городам</h3>
          <div className="sr-geo-options" role="group" aria-label="Города с проектами">
            {locations.map(point => <button key={point.slug} type="button" aria-pressed={point === selected}
              onClick={() => setSelected(point)}>{point.project.city}</button>)}
          </div>
          <label className="sr-geo-select">Город проекта
            <select value={selected.slug} onChange={event => setSelected(locations.find(point => point.slug === event.target.value))}>
              {locations.map(point => <option key={point.slug} value={point.slug}>{point.project.city}</option>)}
            </select>
          </label>
          <div className="sr-geo-result" aria-live="polite" aria-atomic="true">
            <span>{project.city}</span>
            <SiteLink className="sr-geo-case" to={`/${id}/projects/${project.slug}`} sourceUrl={imageSrc(project.images[0].base, 1600)}>
              <img src={imageSrc(project.images[0].base)} width="82" height="62" loading="lazy" decoding="async" alt="" />
              <span>{project.title} <ArrowUpRight size={16} aria-hidden="true" /></span>
            </SiteLink>
            <SiteLink className="sr-geo-gallery" to={`/${id}/projects`} sourceUrl={project.sourceUrl}>Раздел в портфолио</SiteLink>
          </div>
        </div>
      </div>
    </section>
  );
}
