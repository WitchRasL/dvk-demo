import descriptions from '../../data/showroom-product-copy.json';
import { getMuseumDetails } from './museum-details.js';
import { museumProducts } from './museum.js';
import { sampleProducts } from './showroom.js';

export const dimensionAxes = [
  { key: 'height', label: 'Высота' },
  { key: 'width', label: 'Ширина' },
  { key: 'depth', label: 'Глубина' },
];

const index = new Map([...museumProducts, ...sampleProducts].map(p => [p.bitrixId, p]));
const dimensionCache = new WeakMap();
const scalar = /^[0-9]+(?:[.,][0-9]+)?$/;
const orderKeys = { в: 'height', ш: 'width', г: 'depth', д: 'depth' };
const numeric = value => Number(value.replace(',', '.'));

function readTriple(order, text) {
  const values = text.trim().replace(/\s*мм[.]?$/iu, '').split(/\s*[xх×*]\s*/iu);
  if (order.length !== 3 || values.length !== 3 || !values.every(v => scalar.test(v) && numeric(v) > 0)) return {};
  return Object.fromEntries([...order].map((letter, i) => [orderKeys[letter], numeric(values[i])]));
}

function readDimensions(product) {
  const archive = getMuseumDetails(product.slug);
  const specs = product.specs ?? archive?.specs ?? [];
  const description = descriptions[product.bitrixId] ?? archive?.description ?? '';
  const dimensions = {};
  for (const { label, value } of specs) {
    const triplet = label.toLowerCase().match(/^размеры\s+([вшгдxх×* ]+),\s*мм$/u);
    if (triplet) Object.assign(dimensions, readTriple(triplet[1].replace(/[xх×*\s]/gu, ''), value));
    if (scalar.test(value) && numeric(value) > 0) {
      if (/^Общая высота, мм$/iu.test(label)) dimensions.height = numeric(value);
      if (/^Ширина верстака, мм$/iu.test(label)) dimensions.width = numeric(value);
    }
  }
  // Prefer an explicitly identified EXTERNAL size to a contradictory generic triplet.
  const overall = description.match(/(?:внешние (?:размеры|габариты)|габариты внешние)\s*\(([вшгдxх×*\s]+)\)\s*(?:мм)?\s*:\s*([\d.,]+\s*[хx×*]\s*[\d.,]+\s*[хx×*]\s*\d+(?:[.,]\d+)?)(?:\s*мм)?(?=\s|$|[.;])/iu);
  if (overall) Object.assign(dimensions, readTriple(overall[1].toLowerCase().replace(/[хx×*\s]/gu, ''), overall[2]));
  for (const match of description.matchAll(/(?:^|[\n.])\s*(высота|глубина(?: шкафа)?|ширина секции)\s*[-–—:]?\s*(\d+(?:[.,]\d+)?)\s*мм(?=\s|[.,;]|$)/giu)) {
    const k = orderKeys[match[1][0].toLowerCase()];
    if (numeric(match[2]) > 0) dimensions[k] ??= numeric(match[2]);
  }
  return dimensions;
}

export function productDimensions(product) {
  if (!dimensionCache.has(product)) dimensionCache.set(product, readDimensions(product));
  return dimensionCache.get(product);
}

export function dimensionRanges(params) {
  const ranges = [];
  for (const { key, label } of dimensionAxes) {
    const bounds = ['Min', 'Max'].map(suffix => (params.get(key + suffix) ?? '').trim());
    if (bounds.every(v => !v)) continue;
    if (bounds.some(v => v && (!scalar.test(v) || !Number.isFinite(numeric(v))))) {
      return { ranges, error: 'Введите положительное число или ноль в поле «' + label + '».' };
    }
    const min = bounds[0] ? numeric(bounds[0]) : 0;
    const max = bounds[1] ? numeric(bounds[1]) : Infinity;
    if (min > max) return { ranges, error: 'В поле «' + label + '» значение «от» больше значения «до».' };
    ranges.push({ key, min, max });
  }
  return { ranges, error: '' };
}

export function fitsDimensions(product, ranges) {
  return ranges.every(({ key, min, max }) => {
    const value = productDimensions(product)[key];
    return Number.isFinite(value) && value >= min && value <= max;
  });
}

// Classify by purpose before comparing measurements. A museum design service, for example,
// is not an alternative to a display case even if both occupy the same Bitrix category.
function family(product) {
  const name = product.name.toLowerCase().normalize('NFC');
  if (product.direction === 'retail') {
    if (/проектирован|услуг/.test(name)) return null;
    if (/комплекс музейных|музейный комплекс|набор витрин/.test(name)) return 'museum-sets';
    if (/для манекенов/.test(name)) return 'museum-mannequins';
    if (/музейн.*витрин|витрин.*музе|музейное оборудование/.test(name)) {
      const description = descriptions[product.bitrixId] ?? getMuseumDetails(product.slug)?.description ?? '';
      if (/настенн|подвесн[а-яё]* витрин|витрина[^.]{0,40}подвесн|установлен[а-яё ]{0,8}на стену/iu.test(name + ' ' + description.slice(0,320))) return 'museum-wall-cases';
      return 'museum-cases';
    }
    if (/кассовый/.test(name)) return 'cash-counters';
    if (/прилавок/.test(name)) return 'counters';
    if (/ресепшн/.test(name)) return 'receptions';
    if (/стеллаж/.test(name)) return product.sectionId === 'pharmacy-equipment' ? 'pharmacy-racks' : 'retail-racks';
    if (/витрина/.test(name)) return 'retail-cases';
    if (/торговый островок/.test(name)) return 'islands';
  }
  if (product.sectionId === 'playgrounds') {
    if (/горка/.test(name)) return 'slides';
    if (/игровой комплекс|детский городок/.test(name)) return 'play-systems';
    if (/качалка на пружине/.test(name)) return 'spring-riders';
    if (/качалка-балансир/.test(name)) return 'seesaws';
  }
  if (product.sectionId === 'metal-cabinets' && ['document-cabinets', 'archive-cabinets', 'office-cabinets'].includes(product.categoryId)) return 'document-storage';
  if (product.sectionId === 'metal-racks' && ['medium-duty-racks', 'archive-racks'].includes(product.categoryId)) return 'metal-shelf-racks';
  if (product.sectionId === 'benches' && ['metal-benches','concrete-benches','park-benches','benches-with-backrest'].includes(product.categoryId) && !/велопарковка/.test(name)) return 'outdoor-benches';
  if (/велопарковка/.test(name)) return 'bike-parking';
  if (/рабочее место comtex/.test(name)) return 'comtex';
  if (['retail-equipment','branded-equipment','hardware-store-equipment','play-towns','pharmacy-racks','pharmacy-showcases'].includes(product.categoryId)) return null;
  return product.categoryId || null;
}

function series(product) {
  return product.name.toUpperCase().match(/(?:^|[\s«(])([А-ЯЁA-Z]{2,})\s*[-–]\s*\d/u)?.[1];
}
function similarity(source, candidate, groups, line) {
  const shared = (candidate.groups ?? []).filter(g => groups.has(g)).length;
  const a = productDimensions(source);
  const b = productDimensions(candidate);
  const known = dimensionAxes.filter(({ key }) => a[key] && b[key]);
  const distance = known.length ? known.reduce((n, { key }) => n + Math.abs(Math.log(a[key] / b[key])), 0) / known.length : 0;
  const comparable = known.length ? known.length / 3 / (1 + distance) : 0;
  const cost = source.price > 0 && candidate.price > 0 ? 1 / (1 + Math.abs(Math.log(source.price / candidate.price))) : 0;
  return (source.categoryId && candidate.categoryId === source.categoryId ? 5 : 0) +
    (line && series(candidate) === line ? 3 : 0) + Math.min(shared, 4) * .5 + comparable + cost * .25;
}
const productsByFamily = new Map();
for (const product of index.values()) {
  const key = family(product);
  if (!key) continue;
  if (!productsByFamily.has(key)) productsByFamily.set(key, []);
  productsByFamily.get(key).push(product);
}

export function similarShowroomProducts(product, limit = 3) {
  if (limit <= 0) return [];
  const candidates = productsByFamily.get(family(product)) ?? [];
  const groups = new Set(product.groups ?? []);
  const line = series(product);
  return candidates.filter(p => p.bitrixId !== product.bitrixId && p.path !== product.path)
    .map(p => ({ p, score: similarity(product, p, groups, line) }))
    .sort((a, b) => b.score - a.score || a.p.bitrixId - b.p.bitrixId)
    .slice(0, limit).map(row => row.p);
}
