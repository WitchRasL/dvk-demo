import { useEffect, useRef, useState } from 'react';
import { control, divIcon, map, marker, tileLayer } from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Загружаем карту только по запросу. Ссылка на маршрут остаётся доступной и без карты.
export default function OfficeMap({ point, address }) {
  const container = useRef(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (unavailable) return;
    const center = [point.lat, point.lon];
    const view = map(container.current, {
      center, zoom: 16, minZoom: 3, maxZoom: 19, scrollWheelZoom: false,
      zoomControl: false, attributionControl: false,
    });
    control.zoom({ zoomInTitle: 'Приблизить', zoomOutTitle: 'Отдалить' }).addTo(view);
    control.attribution({ prefix: false }).addTo(view);
    const tiles = tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Участники OpenStreetMap</a>',
    });
    let loaded = false;
    tiles.on('tileload', () => { loaded = true; });
    tiles.once('load', () => { if (!loaded) setUnavailable(true); });
    tiles.addTo(view);
    const icon = divIcon({ className: 'office-pin', iconSize: [32, 32], iconAnchor: [16, 38] });
    marker(center, { icon, interactive: false, keyboard: false }).addTo(view)
      .bindTooltip('ДВК Стиль', { permanent: true, className: 'office-caption', direction: 'top', offset: [0, -37], opacity: 1 });

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => view.invalidateSize({ animate: false }));
    observer?.observe(container.current);
    return () => {
      observer?.disconnect();
      view.remove();
    };
  }, [point, unavailable]);

  if (unavailable) return <p role="status">Карта не загрузилась. Откройте адрес в Яндекс Картах по ссылке выше.</p>;
  return <div ref={container} className="office-map" role="region" aria-label={'Карта проезда · ' + address} />;
}
