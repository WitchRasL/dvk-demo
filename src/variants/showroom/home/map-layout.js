const bound = (value, min, max) => Math.min(max, Math.max(min, value));
export const zoomLevels = [1, 2, 4, 8, 16, 32];

export function overview(map) {
  return { x: map.width / 2, y: map.height / 2, zoom: 1 };
}

export function mapView(map, size, camera) {
  const scale = Math.min(size.width / map.width, size.height / map.height) * camera.zoom;
  function center(value, extent, pixels) {
    const half = Math.min(extent / 2, pixels / (2 * scale));
    return bound(value, half, extent - half);
  }
  const x = center(camera.x, map.width, size.width);
  const y = center(camera.y, map.height, size.height);
  return { x, y, scale, left: size.width / 2 - x * scale, top: size.height / 2 - y * scale };
}

let measureContext;
function labelWidth(text, fontSize) {
  if (!measureContext && typeof CanvasRenderingContext2D !== 'undefined') {
    measureContext = document.createElement('canvas').getContext('2d');
  }
  if (!measureContext) return Math.ceil(text.length * fontSize * .65);
  measureContext.font = '600 ' + fontSize + 'px Arial';
  return Math.ceil(measureContext.measureText(text).width);
}

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function placeLabels(points, size, selectedId, zoom) {
  const font = size.width < 540 ? 12 : 13;
  const occupied = [];
  const labels = [];
  const priority = [...points].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId));
  for (const point of priority) {
    const { px, py } = point;
    const selected = point.id === selectedId;
    const padding = selected ? 6 : 3;
    const w = labelWidth(point.name, font) + padding * 2;
    const h = font + 8;
    const gap = selected || zoom > 1 ? 9 : 6;
    const pinHeight = selected || zoom > 1 ? 15 : 10;
    const top = py - pinHeight;
    const positions = [
      [px + gap, top - h / 2], [px - gap - w, top - h / 2],
      [px - w / 2, top - h - 4], [px - w / 2, py + 4],
      [px + gap, py + 4], [px - gap - w, py + 4],
    ];
    if (selected) positions.push([bound(px - w / 2, 2, size.width - w - 2), bound(py - h - pinHeight, 2, size.height - h - 2)]);
    const here = { x: px - 3, y: top, w: 6, h: pinHeight + 1 };
    if (!selected && occupied.some(box => overlaps(here, box))) continue;
    for (const [x, y] of positions) {
      const box = { x, y, w, h };
      if (x < 2 || y < 2 || x + w > size.width - 2 || y + h > size.height - 2) continue;
      if (occupied.some(other => overlaps(box, other))) continue;
      labels.push({ point, box, padding, font });
      occupied.push({ x: x - 2, y: y - 1, w: w + 4, h: h + 2 }, here);
      break;
    }
  }
  return labels;
}

/* Representative points of the Natural Earth admin-1 polygons in the client-map.svg projection.
   At small scales the label offsets keep neighbouring names apart. */
const boundaryRegions = [
  { id: 'UA-65', name: 'Херсонская область', x: 73.21, y: 426.68, span: 24, direction: [-1, -1] },
  { id: 'UA-23', name: 'Запорожская область', x: 95.11, y: 443.30, span: 23, direction: [1, -1] },
  { id: 'UA-09', name: 'Луганская область', x: 155.92, y: 462.75, span: 25, direction: [1, 1] },
  { id: 'UA-14', name: 'Донецкая область', x: 129, y: 457.24, span: 26, direction: [0, 1] },
  { id: 'UA-43', name: 'Крым', x: 47.78, y: 450.15, span: 16, direction: [0, -1] },
  { id: 'UA-40', name: 'Севастополь', x: 31.86, y: 446.90, span: 4, direction: [-1, 1] },
];

export function boundaryCamera(map, size) {
  // Bounding box of all six polygons, including coastal islands, in map units.
  const west = 28, east = 176, north = 398, south = 487;
  const base = mapView(map, size, overview(map)).scale;
  const fit = Math.min((size.width - 32) / (east - west), (size.height - 32) / (south - north));
  const zoom = zoomLevels.filter(level => level * base <= fit).at(-1) ?? 1;
  return { x: (west + east) / 2, y: (north + south) / 2, zoom };
}

export function regionLabels(view, size, cities, cityLabels) {
  if (view.scale < 1.15) return [];
  const points = boundaryRegions.map(region => ({
    ...region, px: region.x * view.scale + view.left, py: region.y * view.scale + view.top,
  })).filter(p => p.px >= 0 && p.px <= size.width && p.py >= 0 && p.py <= size.height);
  const occupied = [
    ...cityLabels.map(label => label.box),
    ...cities.map(p => ({ x: p.px - 6, y: p.py - 16, w: 12, h: 17 })),
  ];
  const font = size.width < 540 ? 12 : 13;
  const labels = [];
  for (const point of points) {
    const { px, py } = point;
    const text = size.width < 420 ? point.name.replace(' область', ' обл.') : point.name;
    const w = labelWidth(text, font) + 6, h = font + 5;
    const options = [];
    if (point.span * view.scale >= w) options.push([px - w / 2, py - h / 2]);
    for (const gap of [10, 26, 44, 66, 90]) {
      for (const [dx, dy] of [point.direction, [0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, 1], [-1, -1], [1, 1]]) {
        options.push([px + dx * (w / 2 + gap) - w / 2, py + dy * (h / 2 + gap) - h / 2]);
      }
    }
    const anchors = points.filter(p => p !== point).map(p => ({ x: p.px - 3, y: p.py - 3, w: 6, h: 6 }));
    const blocked = [...occupied, ...anchors];
    for (const [x, y] of options) {
      const box = { x: bound(x, 3, size.width - w - 3), y: bound(y, 3, size.height - h - 3), w, h };
      if (blocked.some(other => overlaps(box, other))) continue;
      const endX = bound(px, box.x, box.x + w), endY = bound(py, box.y, box.y + h);
      labels.push({ point, text, box, font, leader: Math.hypot(endX - px, endY - py) > 3 ? { x: endX, y: endY } : null });
      occupied.push({ x: box.x - 2, y: box.y - 2, w: w + 4, h: h + 4 });
      break;
    }
  }
  return labels;
}
