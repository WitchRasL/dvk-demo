import taxonomy from '../../data/categories.json';
import selection from '../../data/showroom-catalog.json';
import productCovers from '../../data/showroom-product-covers.json';
import pages from '../../data/showroom-page-index.json';
import projects from '../../data/projects.json';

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
for (const record of selection.sections) {
  const node = { ...record, path: '/catalog/' + record.code + '/', children: [] };
  paths.set(node.path, node);
  byCode.set(record.code, node);
}
for (const record of selection.sections) {
  const node = byCode.get(record.code);
  node.parent = byCode.get(record.parent);
  node.parent.children.push(node);
}
for (const direction of taxonomy.directions) {
  for (const section of direction.sections) {
    const node = paths.get(sourcePath(section.sourceUrl));
    const sectionPath = '/catalog/' + direction.slug + '/' + section.slug + '/';
    aliases.set(sectionPath, node);
    for (const child of section.categories) aliases.set(sectionPath + child.slug + '/', paths.get(sourcePath(child.sourceUrl)));
  }
}

function galleryFor(record) {
  const cover = productCovers[record.bitrixId];
  if (!cover) return record.images;
  const { scene, ...white } = cover;
  const photos = scene ? [white, scene] : [white];
  return photos.map((photo, index) => ({
    ...photo, w: 1280, h: 1024, widths: [1280], presentation: index === 0 ? 'cover' : 'photo',
  }));
}

export const sampleProducts = selection.products.map(record => {
  const path = sourcePath(record.sourceUrl);
  const industries = taxonomy.industries.filter(i =>
    i.categoryIds?.some(id => record.groups.includes(categoryCodes.get(id))) ||
    (i.sourceUrl && record.groups.includes(sourcePath(i.sourceUrl).split('/')[2]))
  ).map(i => i.id);
  const images = galleryFor(record);
  const product = { ...record, id: record.slug, path, industries, images };
  productsByPath.set(path, product);
  return product;
});
const pagesByPath = new Map(pages.map(page => [page.path, page]));
const ownedHosts = new Set(['dvk-style.ru', 'www.dvk-style.ru', 'msk.dvk-style.ru']);
const special = new Map([['/', ''], ['/projects/', '/projects'], ['/company/contacts/', '/contacts'],
  ['/company/partners_and_clients/clients/', '/company/partners_and_clients/'],
  ['/company/partners_and_clients/partners/', '/company/partners_and_clients/'],
  ['/services/transportnye-uslugi/dostavka-transportom-dvk-stil/', '/services/transportnye-uslugi/dostavka-transportom-dvk-elit/']]);
for (const page of pages.filter(p => p.parent === '/company/partners_and_clients/')) {
  special.set(page.path.replace('partners_and_clients/', 'partners_and_clients/clients/'), page.path);
}

export const catalogRoot = catalog;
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
  const path = normalPath(url.pathname);
  const target = paths.get(path)?.path ?? aliases.get(path)?.path ?? special.get(path) ??
    pagesByPath.get(path)?.alias ?? pagesByPath.get(path)?.path ?? productsByPath.get(path)?.path;
  return target == null ? null : root + target;
}
export function productsForScope(scope) {
  if (!scope || scope === catalog) return sampleProducts;
  return sampleProducts.filter(p => scope.direction ? p.direction === scope.direction : p.groups.includes(scope.code));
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
export const showroomSearchRows = [
  ['Музейные витрины', '/catalog/vitriny-dlya-muzeya/', 'Раздел каталога'],
  ['Металлические верстаки', '/catalog/verstaki/', 'Раздел каталога'],
  ...[...paths.values()].map(n => [n.name, n.path, 'Раздел каталога']),
  ...sampleProducts.map(p => [p.name, p.path, 'Товар']),
  ...taxonomy.industries.map(i => [i.name, '/solutions/' + i.slug, 'Решение']),
  ...projects.map(p => [p.title, '/projects/' + p.slug, 'Проект']),
  ...pages.filter(p => !p.alias).map(p => {
    let kind = 'Страница сайта';
    if (p.parent?.startsWith('/articles/') && p.parent !== '/articles/') kind = 'Статья';
    if (p.parent === '/news/') kind = 'Новость';
    if (p.parent === '/actions/') kind = 'Акция';
    return [p.title, special.get(p.path) ?? p.path, kind];
  }),
];
