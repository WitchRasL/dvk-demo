import seo from '../../data/showroom-seo.json';
import previewNews from '../../data/showroom-news-preview.json';
import { isShowroomPreview } from '../demo/demo.js';

// The primary domain and the Moscow subdomain used the same Bitrix templates.
function expand(record, name = '') {
  if (!record) return {};
  const moscow = typeof window !== 'undefined' && window.location.hostname === 'msk.dvk-style.ru';
  return Object.fromEntries(Object.entries(record).map(([field, value]) => [field, value
    .replaceAll('{NAME}', () => name)
    .replaceAll('{MONT}', moscow ? '' : ' и монтажом')
    .replaceAll('{CITY_P}', moscow ? 'Москве' : 'Санкт-Петербурге')]));
}

export function productSeo(product) {
  return expand(seo.formats[seo.products[product.bitrixId]], product.name);
}

export function originalHeading(path) {
  return seo.pages[path]?.h1;
}

export function pageSeo(path) {
  const meta = expand(seo.pages[path]);
  const title = isShowroomPreview() && previewNews[path]?.title;
  if (!title) return meta;
  return { ...meta, h1: title, title: title + ' | ДВК Стиль', alt: title, imageTitle: title, previewAlt: title, previewTitle: title };
}

export function sourcePath(pathname) {
  const path = pathname.replace(/^\/showroom(?=\/|$)/, '').replace(/\/+$/, '');
  if (path === '/contacts') return '/company/contacts/';
  return path.endsWith('.php') ? path : path + '/';
}
