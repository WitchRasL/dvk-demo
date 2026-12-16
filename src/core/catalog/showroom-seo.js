import seo from '../../data/showroom-seo.json';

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

export function pageSeo(path) {
  return expand(seo.pages[path]);
}

export function sourcePath(pathname) {
  const path = pathname.replace(/^\/showroom(?=\/|$)/, '').replace(/\/+$/, '');
  if (path === '/contacts') return '/company/contacts/';
  return path.endsWith('.php') ? path : path + '/';
}
