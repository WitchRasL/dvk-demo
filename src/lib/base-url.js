// Все пути к ассетам — через asset(): на GitHub Pages сайт живёт в /dvk-demo/.
const localImages = new Set(import.meta.env.LOCAL_IMAGES || []);
const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/**
 * @param {string} path путь внутри public/, например 'images/products/<slug>/1-800.webp'
 * @returns {string} путь от import.meta.env.BASE_URL; внешние адреса и data: — без изменений
 */
export function asset(path) {
  const value = String(path ?? '');
  if (EXTERNAL.test(value)) return value;
  const file = value.replace(/^\/+/, '');
  if (import.meta.env.SHARED_IMAGE_BASE && file.startsWith('images/') && !localImages.has(file.split(/[?#]/)[0])) {
    return import.meta.env.SHARED_IMAGE_BASE + file;
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base.endsWith('/') ? base : `${base}/`}${file}`;
}
