import redirects from '../../data/showroom-redirects.json';
import taxonomy from '../../data/categories.json';
import selection from '../../data/showroom-catalog.json';
import folderNames from '../../data/showroom-folder-names.json';
import { showroomGallery } from './showroom-gallery.js';
import { originalHeading } from './showroom-seo.js';
import sourcePages from '../../data/showroom-page-index.json';
import previewNews from '../../data/showroom-news-preview.json';
import { isShowroomPreview } from '../demo/demo.js';
import projects from '../../data/projects.json';
import { showroomFeatured } from './showroom-featured.js';

const root = '/showroom';
const base = 'https://dvk-style.ru';
const catalog = { name: 'Каталог', path: '/catalog/', children: [] };
const paths = new Map([[catalog.path, catalog]]);
const byCode = new Map();
const aliases = new Map();
const productsByPath = new Map();
const categoryCodes = new Map(taxonomy.directions.flatMap(d => d.sections.flatMap(s =>
  s.categories.map(c => [c.id, new URL(c.sourceUrl).pathname.split('/')[2]]))));
function normalPath(value) {
  const path = value.replace(/\/index\.php\/?$/, '/').replace(/\/+$/, '');
  return path.endsWith('.php') ? path : path + '/';
}
const sourcePath = value => normalPath(new URL(value, base).pathname);

for (const direction of taxonomy.directions) {
  const node = { name: direction.name, path: '/catalog/' + direction.slug + '/', direction: direction.id, parent: catalog, children: [] };
  paths.set(node.path, node);
  byCode.set(direction.id, node);
  catalog.children.push(node);
}
// Vite compacts the production index. Development uses the source records.
const records = selection.products ?? selection.rows.map(([
  bitrixId, slug, name, direction, sectionId, categoryId, groups, folder, price, oldPrice, priceNote, sizes, chunk,
]) => ({
  bitrixId, slug, name, direction, sectionId, categoryId, price, oldPrice, priceNote,
  groups: groups.map(index => selection.sections[index].code),
  sourceUrl: base + '/catalog/' + selection.sections[folder].code + '/' + slug + '/',
  specs: sizes?.map(([label, value]) => ({ label, value })),
  detailChunk: selection.chunks[chunk],
}));
const groupCounts = new Map();
for (const product of records) {
  for (const code of product.groups) groupCounts.set(code, (groupCounts.get(code) ?? 0) + 1);
}
for (const record of selection.sections) {
  const node = { ...record, count: groupCounts.get(record.code) ?? 0, path: '/catalog/' + record.code + '/', children: [] };
  if (folderNames[record.code]) {
    node.searchTerms = record.name;
    node.name = folderNames[record.code];
  }
  paths.set(node.path, node);
  byCode.set(record.code, node);
}
for (const record of selection.sections) {
  const node = byCode.get(record.code);
  node.parent = byCode.get(record.parent);
  // Сохранённые адреса пустых серий остаются доступны, но в навигации их не предлагаем.
  if (node.count) node.parent.children.push(node);
}
for (const direction of taxonomy.directions) {
  for (const section of direction.sections) {
    const node = paths.get(sourcePath(section.sourceUrl));
    const sectionPath = '/catalog/' + direction.slug + '/' + section.slug + '/';
    aliases.set(sectionPath, node);
    for (const child of section.categories) aliases.set(sectionPath + child.slug + '/', paths.get(sourcePath(child.sourceUrl)));
  }
}

const industriesByGroup = new Map();
for (const industry of taxonomy.industries) {
  const codes = (industry.categoryIds ?? []).map(id => categoryCodes.get(id));
  if (industry.sourceUrl) codes.push(sourcePath(industry.sourceUrl).split('/')[2]);
  for (const code of codes.filter(Boolean)) {
    if (!industriesByGroup.has(code)) industriesByGroup.set(code, []);
    industriesByGroup.get(code).push(industry.id);
  }
}
export const sampleProducts = records.map(record => {
  const path = sourcePath(record.sourceUrl);
  const industries = [...new Set(record.groups.flatMap(group => industriesByGroup.get(group) ?? []))];
  let images;
  const product = { ...record, id: record.slug, path, industries,
    get images() { return images ??= showroomGallery(record); },
  };
  productsByPath.set(path, product);
  return product;
});
// Макет V3 использует свой календарь. Исходные даты Битрикса и адреса новостей сохраняются.
const pages = isShowroomPreview()
  ? sourcePages.map(page => previewNews[page.path] ? { ...page, ...previewNews[page.path] } : page)
  : sourcePages;
const pagesByPath = new Map(pages.map(page => [page.path, page]));
const ownedHosts = new Set(['dvk-style.ru', 'www.dvk-style.ru', 'msk.dvk-style.ru']);
const special = new Map([['/', ''], ['/projects/', '/projects'], ['/company/contacts/', '/contacts'],
  ['/company/partners_and_clients/clients/', '/company/partners_and_clients/'],
  ['/company/partners_and_clients/partners/', '/company/partners_and_clients/'],
  ['/services/transportnye-uslugi/dostavka-transportom-dvk-stil/', '/services/transportnye-uslugi/dostavka-transportom-dvk-elit/']]);
for (const page of pages.filter(p => p.parent === '/company/partners_and_clients/')) {
  special.set(page.path.replace('partners_and_clients/', 'partners_and_clients/clients/'), page.path);
}

// Прямые старые ссылки в превью используют ту же таблицу, что серверные 301.
export function legacyTarget(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) return null;
  let key;
  try { key = decodeURI(path); } catch { return null; }
  return redirects[key] ?? redirects[key.toLowerCase()] ?? redirects[normalPath(key)] ?? null;
}

export const catalogRoot = catalog;
// Прямые ссылки на вложенные разделы не меняют дерево, адреса товаров и подсчёт позиций.
export function catalogFolders(scope) {
  const children = scope?.children ?? [];
  switch (scope?.direction) {
    case 'retail': return [byCode.get('vitriny-dlya-muzeya'), ...children];
    case 'landscape': return [...children, byCode.get('detskie-gorodki')];
    case 'metal': return [...children, byCode.get('verstaki')];
    default: return children;
  }
}
export const showroomPages = pages;
export const showroomPath = path => root + path;
export function showroomCatalogAt(path) {
  const key = normalPath(path);
  return paths.get(key) ?? aliases.get(key);
}
export function showroomProductAt(path) { return productsByPath.get(normalPath(path)); }
export function showroomPageAt(path) { return pagesByPath.get(normalPath(path)); }
export function showroomRouteFor(source) {
  if (!source) return null;
  let url;
  try { url = new URL(source, base); } catch { return null; }
  if (!ownedHosts.has(url.hostname)) return null;
  const path = normalPath(legacyTarget(url.pathname) ?? url.pathname);
  const folder = paths.get(path) ?? aliases.get(path);
  const query = folder && url.searchParams.get('q')?.trim();
  const target = folder?.path ?? special.get(path) ??
    pagesByPath.get(path)?.alias ?? pagesByPath.get(path)?.path ?? productsByPath.get(path)?.path;
  return target == null ? null : root + target + (query ? '?q=' + encodeURIComponent(query) : '');
}
export function productsForScope(scope) {
  if (!scope || scope === catalog) return sampleProducts;
  if (!scope.direction) return sampleProducts.filter(p => p.groups.includes(scope.code));
  const items = sampleProducts.filter(p => p.direction === scope.direction);
  const featured = showroomFeatured.map(slug => items.find(p => p.slug === slug)).filter(Boolean);
  return [...featured, ...items.filter(p => !featured.includes(p))];
}
export function catalogCrumbs(scope) {
  const crumbs = [];
  for (let node = scope; node; node = node.parent) crumbs.unshift({ label: node.name, to: root + node.path });
  return [{ label: 'Главная', to: root }, ...crumbs];
}
export function productScope(product) {
  const primary = product.path?.split('/')[2];
  return byCode.get(primary) ?? byCode.get(product.groups?.at(-1)) ?? catalog;
}
// People searching by the former Bitrix headings should reach the same V3 labels.
function searchTerms(path, label, terms) {
  const legacy = originalHeading(path);
  return legacy && legacy !== label && legacy !== terms ? [terms, legacy].filter(Boolean).join(' ') : terms;
}
export const showroomSearchRows = [
  ...[...paths.values()].filter(n => n.count !== 0).map(n => [n.name, n.path, 'Раздел каталога', searchTerms(n.path, n.name, n.searchTerms)]),
  ...sampleProducts.map(p => [p.name, p.path, 'Товар']),
  ...taxonomy.industries.map(i => [i.name, '/solutions/' + i.slug, 'Решение']),
  ...projects.map(p => [p.title, '/projects/' + p.slug, 'Проект']),
  ...pages.filter(p => !p.alias && !legacyTarget(p.path)).map(p => {
    let kind = 'Страница сайта';
    if (p.parent?.startsWith('/articles/') && p.parent !== '/articles/') kind = 'Статья';
    if (p.parent === '/news/') kind = 'Новость';
    if (p.parent === '/actions/') kind = 'Акция';
    return [p.title, special.get(p.path) ?? p.path, kind, searchTerms(p.path, p.title, p.searchTerms)];
  }),
];
