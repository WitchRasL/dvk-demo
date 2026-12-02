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
