import { useEffect, useRef, useState } from 'react';
import { Expand, Minus, Plus, RotateCcw, X, ZoomIn } from 'lucide-react';
import { asset } from '../../../lib/base-url.js';
import { boundaryCamera, mapView, overview, placeLabels, regionLabels, zoomLevels } from './map-layout.js';

const background = asset('media/showroom/client-map.svg?v=2');
const pin = 'M0 0C-1.6-2.8-6.1-7.3-6.1-10.8a6.1 6.1 0 1 1 12.2 0C6.1-7.3 1.6-2.8 0 0Z';

export function ClientMap({ map, selected, camera, setCamera, onSelect, expanded, onExpand }) {
  const svgRef = useRef(null);
  const gesture = useRef(null);
  const [size, setSize] = useState({ width: 800, height: 450 });

  useEffect(() => {
    const svg = svgRef.current;
    function resize() {
      const { width, height } = svg.getBoundingClientRect();
      if (width > 0 && height > 0) setSize(old => old.width === width && old.height === height ? old : { width, height });
    }
    resize();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  const view = mapView(map, size, camera);
  const screenPoint = p => ({ ...p, px: p.x * view.scale + view.left, py: p.y * view.scale + view.top });
  const visible = p => p.px >= 0 && p.px <= size.width && p.py >= 0 && p.py <= size.height;
  const places = map.places.map(screenPoint).filter(visible);
  const labels = placeLabels(places, size, selected.id, camera.zoom);
  const regions = camera.zoom > 1 ? regionLabels(view, size, places, labels) : [];
  const labeled = new Set(labels.map(label => label.point.id));
  const ordered = [...places].sort((a, b) => Number(a.id === selected.id) - Number(b.id === selected.id)
    || Number(labeled.has(a.id)) - Number(labeled.has(b.id)));

  function changeZoom(direction) {
    const index = zoomLevels.indexOf(camera.zoom) + direction;
    if (index < 0 || index >= zoomLevels.length) return;
    if (zoomLevels[index] === 1) return setCamera(overview(map));
    const focus = camera.zoom === 1 ? selected : view;
    setCamera({ x: focus.x, y: focus.y, zoom: zoomLevels[index] });
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    gesture.current = {
      pointer: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: view.x, y: view.y, dragged: false,
      place: event.target.closest('[data-place]')?.getAttribute('data-place'),
    };
  }
  function pointerMove(event) {
    const start = gesture.current;
    if (!start || start.pointer !== event.pointerId) return;
    const dx = event.clientX - start.startX;
    const dy = event.clientY - start.startY;
    if (!start.dragged && Math.hypot(dx, dy) < 5) return;
    start.dragged = true;
    if (camera.zoom === 1) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
    setCamera({ x: start.x - dx / view.scale, y: start.y - dy / view.scale, zoom: camera.zoom });
  }
  function pointerUp(event) {
    const start = gesture.current;
    gesture.current = null;
    if (!start || start.pointer !== event.pointerId || start.dragged || !start.place) return;
    const place = map.places.find(p => p.id === start.place);
    if (place) onSelect(place);
  }
  function keyDown(event) {
    const step = 80 / view.scale;
    const offsets = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (offsets[event.key] && camera.zoom > 1) {
      event.preventDefault();
      const [dx, dy] = offsets[event.key];
      setCamera({ x: view.x + dx, y: view.y + dy, zoom: camera.zoom });
    }
    if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault();
      changeZoom(event.key === '-' ? -1 : 1);
    }
  }

  return <div className="sr-atlas" data-expanded={expanded || undefined}>
    <div className="sr-atlas-key">
      <span>Штриховка — территории, перечисленные в Конституции РФ и международно признанные частью Украины.</span>
      <button type="button" onClick={() => setCamera(boundaryCamera(map, size))} aria-label="Приблизить территории со штриховкой">
        <ZoomIn size={17} aria-hidden="true" /><span>Приблизить</span>
      </button>
    </div>
    <svg className="sr-atlas-canvas" ref={svgRef} viewBox={'0 0 ' + size.width + ' ' + size.height}
      role="img" aria-label="Карта заказчиков с подписями населённых пунктов"
      tabIndex={0} data-zoom={camera.zoom} onKeyDown={keyDown} onPointerDown={pointerDown}
      onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={() => { gesture.current = null; }}>
      <desc>Метки обозначают населённые пункты с заказчиками. Штриховка обозначает Крым, Севастополь, Донецкую, Луганскую, Запорожскую и Херсонскую области.</desc>
      <metadata>
        Границы регионов — Natural Earth (https://www.naturalearthdata.com/).
        Координаты — GeoNames (https://www.geonames.org/), CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
        Отобраны и спроецированы по рабочей карте и портфолио ДВК Стиль.
      </metadata>
      <image href={background} x={view.left} y={view.top}
        width={map.width * view.scale} height={map.height * view.scale} preserveAspectRatio="none" />
      {regions.map(({ point, text, box, font, leader }) => <g key={point.id} className="sr-atlas-region" data-region={point.id}>
        <title>{point.name}</title>
        {leader && <>
          <line x1={point.px} y1={point.py} x2={leader.x} y2={leader.y} />
          <circle cx={point.px} cy={point.py} r="2" />
        </>}
        <text x={box.x + box.w / 2} y={box.y + box.h / 2} dy=".35em" fontSize={font} textAnchor="middle">{text}</text>
      </g>)}
      {ordered.map(p => {
        const active = p.id === selected.id;
        const showPin = labeled.has(p.id) || camera.zoom >= 4;
        const scale = active ? 1.1 : camera.zoom === 1 ? .75 : .94;
        return <g key={p.id} data-place={p.id} transform={'translate(' + p.px + ' ' + p.py + ')'}>
          <title>{p.inferred ? p.name + ' · название определено по положению булавки на фотографии' : p.name}</title>
          <circle r={camera.zoom === 1 ? 5 : 10} fill="transparent" />
          {showPin ? <g transform={'scale(' + scale + ')'}>
            <path d={pin} fill={active ? '#ffdb87' : '#f1b458'} stroke="#493520" strokeWidth="1.25" />
            <circle cy="-10.6" r="2" fill="#573e25" />
          </g> : <circle className="sr-atlas-town" r={active ? 6 : 2.8} />}
        </g>;
      })}
      {labels.map(({ point, box, padding, font }) => {
        const active = point.id === selected.id;
        return <g key={point.id} className="sr-atlas-label" data-place={point.id} data-active={active || undefined}>
          {active && <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="3" />}
          <text x={box.x + padding} y={box.y + box.h / 2} dy=".35em" fontSize={font}
            className={active ? 'sr-geo-pin' : undefined}>{point.name}</text>
        </g>;
      })}
    </svg>
    <div className="sr-atlas-toolbar" role="group" aria-label="Управление картой">
      <button type="button" aria-label="Уменьшить карту" disabled={camera.zoom === 1} onClick={() => changeZoom(-1)}><Minus size={17} /></button>
      <button type="button" aria-label="Увеличить карту" disabled={camera.zoom === zoomLevels.at(-1)} onClick={() => changeZoom(1)}><Plus size={17} /></button>
      <button type="button" className="sr-atlas-reset" disabled={camera.zoom === 1} onClick={() => setCamera(overview(map))}><RotateCcw size={15} />Вся карта</button>
      <button type="button" className="sr-atlas-open" onClick={onExpand} aria-label={expanded ? 'Закрыть большую карту' : 'Открыть карту крупнее'}>
        {expanded ? <X size={17} /> : <Expand size={17} />}<span>{expanded ? 'Закрыть' : 'Крупнее'}</span>
      </button>
    </div>
  </div>;
}
