import { useRef, useState } from 'react';
import { getClientGeography } from '../../../core/catalog/index.js';
import { SectionHeading } from '../ui.jsx';
import { ClientMap } from './ClientMap.jsx';
import { overview } from './map-layout.js';

const map = getClientGeography();
const cities = [...map.places].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const projects = cities.filter(p => p.project);
const otherPlaces = cities.filter(p => !p.project);
const options = places => places.map(p => <option key={p.id} value={p.id}>{p.name}</option>);

function PlaceSelect({ selected, onSelect }) {
  return <label className="sr-geo-select">Населённый пункт
    <select value={selected.id} onChange={event => onSelect(map.places.find(p => p.id === event.target.value))}>
      <optgroup label="Города с проектами">{options(projects)}</optgroup>
      <optgroup label="Другие населённые пункты">{options(otherPlaces)}</optgroup>
    </select>
  </label>;
}

export function followMapAnchor(target) {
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
}

export function ClientGeography() {
  const dialog = useRef(null);
  const opener = useRef(null);
  const [selected, setSelected] = useState(map.places[0]);
  const [camera, setCamera] = useState(() => overview(map));
  const [expanded, setExpanded] = useState(false);

  function selectPlace(place) {
    setSelected(place);
    setCamera(view => ({ x: place.x, y: place.y, zoom: Math.max(view.zoom, 4) }));
  }
  function openMap(event) {
    opener.current = event.currentTarget;
    setExpanded(true);
    if (typeof dialog.current.showModal === 'function') dialog.current.showModal();
    else {
      dialog.current.setAttribute('open', '');
      dialog.current.focus();
    }
  }
  function closeMap() {
    dialog.current?.removeAttribute('open');
    setExpanded(false);
    opener.current?.focus({ preventScroll: true });
  }
  const viewer = { map, selected, camera, setCamera, onSelect: selectPlace };
  return (
    <section id="geography" className="sr-geography sr-wrap" aria-labelledby="sr-geography-title">
      <SectionHeading id="sr-geography-title" title={<>География наших <em>заказчиков</em></>} showMark={false} />
      <ClientMap {...viewer} onExpand={openMap} />
      <dialog ref={dialog} tabIndex={-1} onKeyDown={event => { if (event.key === 'Escape' && !dialog.current.showModal) closeMap(); }} className="sr-atlas-dialog" aria-label="Большая карта заказчиков" onClose={closeMap}>
        {expanded && <>
          <div className="sr-atlas-dialog-head"><h3>География заказчиков</h3><PlaceSelect selected={selected} onSelect={selectPlace} /></div>
          <ClientMap {...viewer} expanded onExpand={() => typeof dialog.current.close === 'function' ? dialog.current.close() : closeMap()} />
        </>}
      </dialog>
    </section>
  );
}
