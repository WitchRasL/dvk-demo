import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useLocation } from 'react-router';
import { getClientGeography, getProject } from '../../../core/catalog/index.js';
import { useVariant } from '../../../core/variants/VariantContext.jsx';
import { imageSrc } from '../../../lib/images.js';
import { SiteLink } from '../navigation.jsx';
import { SectionHeading } from '../ui.jsx';
import { ClientMap } from './ClientMap.jsx';
import { overview } from './map-layout.js';

const map = getClientGeography();
const cities = map.places.filter(p => !p.area).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const areas = map.places.filter(p => p.area).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const projects = cities.filter(p => p.project);
const otherPlaces = cities.filter(p => !p.project);
const options = places => places.map(p => <option key={p.id} value={p.id}>{p.name}</option>);

function PlaceSelect({ selected, onSelect }) {
  return <label className="sr-geo-select">Город или район
    <select value={selected.id} onChange={event => onSelect(map.places.find(p => p.id === event.target.value))}>
      <optgroup label="Города с проектами">{options(projects)}</optgroup>
      <optgroup label="Другие населённые пункты">{options(otherPlaces)}</optgroup>
      <optgroup label="Приблизительные районы">{options(areas)}</optgroup>
    </select>
  </label>;
}

export function ClientGeography() {
  const { id } = useVariant();
  const { hash } = useLocation();
  const section = useRef(null);
  const dialog = useRef(null);
  const opener = useRef(null);
  const [selected, setSelected] = useState(map.places[0]);
  const [camera, setCamera] = useState(() => overview(map));
  const [expanded, setExpanded] = useState(false);
  const project = selected.project ? getProject(selected.project) : null;

  useEffect(() => {
    if (hash !== '#geography') return;
    const target = section.current;
    let active = true;
    function align() {
      if (active) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    // К шрифту и фотографиям выше карты могут примениться размеры уже после перехода по ссылке.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(document.body);
    const frame = requestAnimationFrame(align);
    document.fonts?.ready.then(align);
    const events = ['pointerdown', 'touchstart', 'wheel', 'keydown'];
    function stop() {
      active = false;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      events.forEach(name => window.removeEventListener(name, stop, true));
    }
    events.forEach(name => window.addEventListener(name, stop, { capture: true, passive: true }));
    const end = window.setTimeout(stop, 2000);
    return () => { window.clearTimeout(end); stop(); };
  }, [hash]);

  function selectPlace(place) {
    setSelected(place);
    setCamera(view => ({ x: place.x, y: place.y, zoom: Math.max(view.zoom, place.area ? 2 : 4) }));
  }
  function openMap(event) {
    opener.current = event.currentTarget;
    setExpanded(true);
    dialog.current.showModal();
  }
  function closeMap() {
    setExpanded(false);
    opener.current?.focus({ preventScroll: true });
  }
  const viewer = { map, selected, camera, setCamera, onSelect: selectPlace };
  return (
    <section ref={section} id="geography" className="sr-geography sr-wrap" aria-labelledby="sr-geography-title">
      <SectionHeading id="sr-geography-title" title={<>География наших <em>заказчиков</em></>} />
      <div className="sr-geo-layout">
        <figure className="sr-geo-figure">
          <ClientMap {...viewer} onExpand={openMap} />
          <figcaption className="sr-geo-caption">
            <span className="sr-atlas-key"><i aria-hidden="true" />Населённый пункт</span>
            <span className="sr-atlas-key sr-atlas-key--area"><i aria-hidden="true" />Примерное расположение</span>
            <details><summary>Источники карты</summary><span>Отметки с рабочей карты ДВК Стиль и из портфолио. Границы регионов — <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>. Координаты населённых пунктов — <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>).</span></details>
          </figcaption>
        </figure>
        <div className="sr-geo-projects">
          <h3>Найти на карте</h3>
          <PlaceSelect selected={selected} onSelect={selectPlace} />
          <div className="sr-geo-shortcuts">
            <p>Города с проектами</p>
            <div className="sr-geo-options" role="group" aria-label="Города с проектами">
              {projects.map(point => <button key={point.id} type="button" aria-pressed={point.id === selected.id}
                onClick={() => selectPlace(point)}>{point.name}</button>)}
            </div>
          </div>
          <div className="sr-geo-result" aria-live="polite" aria-atomic="true">
            <span>{selected.name}</span>
            {project ? <>
              <SiteLink className="sr-geo-case" to={'/' + id + '/projects/' + project.slug} sourceUrl={imageSrc(project.images[0].base, 1600)}>
                <img src={imageSrc(project.images[0].base)} width="82" height="62" loading="lazy" decoding="async" alt="" />
                <span>{project.title} <ArrowUpRight size={16} aria-hidden="true" /></span>
              </SiteLink>
              <SiteLink className="sr-geo-gallery" to={'/' + id + '/projects'} sourceUrl={project.sourceUrl}>Раздел в портфолио</SiteLink>
            </> : <p>{selected.area ? 'На рабочей карте булавкой отмечен этот район. Точный населённый пункт требует уточнения.' : 'Отметка на рабочей карте заказчиков ДВК Стиль.'}</p>}
          </div>
        </div>
      </div>
      <dialog ref={dialog} className="sr-atlas-dialog" aria-label="Большая карта заказчиков" onClose={closeMap}>
        {expanded && <>
          <div className="sr-atlas-dialog-head"><h3>География заказчиков</h3><PlaceSelect selected={selected} onSelect={selectPlace} /></div>
          <ClientMap {...viewer} expanded onExpand={() => dialog.current.close()} />
        </>}
      </dialog>
    </section>
  );
}
