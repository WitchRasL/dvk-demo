import records from '../../data/museum-catalog.json';
import { showroomGallery } from './showroom-gallery.js';
import { isShowroomPreview } from '../demo/demo.js';

const origin = 'https://dvk-style.ru';
export const museumSectionPath = '/catalog/vitriny-dlya-muzeya/';
export const museumSectionRoute = '/showroom' + museumSectionPath;

// Состав раздела взят из Битрикса. Путь каждой карточки сохранён с действующего сайта.
export const museumProducts = records.map(record => {
  const path = new URL(record.sourceUrl).pathname;
  const slug = path.split('/').filter(Boolean).at(-1);
  return { ...record, images: isShowroomPreview() ? showroomGallery(record) : record.images, id: slug, slug, path, direction: 'retail', sectionId: 'trade-equipment',
    categoryId: 'museum-equipment', industries: ['museums'], kind: 'showcase' };
});

const byPath = new Map(museumProducts.map(product => [product.path, product]));
const withSlash = path => path.endsWith('/') ? path : path + '/';

/** Только готовые страницы основного домена открываются внутри V3. */
export function museumRouteFor(source) {
  if (!source) return null;
  const url = new URL(source, origin);
  const path = withSlash(url.pathname);
  if (url.origin !== origin || (path !== museumSectionPath && !byPath.has(path))) return null;
  return '/showroom' + path;
}

export function museumPageAt(pathname) {
  if (!pathname.startsWith('/showroom/catalog/')) return null;
  const path = withSlash(pathname.slice('/showroom'.length));
  if (path === museumSectionPath) return { product: null };
  const product = byPath.get(path);
  return product ? { product } : null;
}
