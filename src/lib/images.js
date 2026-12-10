// Для каждого изображения перечисляем размеры, которые действительно есть на сайте.
import { asset } from './base-url.js';
import photoRevisions from '../data/catalog-photo-revisions.json';

export const IMAGE_WIDTHS = [800, 1600];

/** @param {string} base @param {number[]} [widths] Фактические размеры файлов для srcset. */
export function srcSet(base, widths = IMAGE_WIDTHS) {
  return widths.map((width) => `${imageSrc(base, width)} ${width}w`).join(', ');
}

/** @param {string} base @param {number} [width] → src одного размера */
export function imageSrc(base, width = 800) {
  const file = `${base}-${width}.webp`;
  const revision = photoRevisions[file];
  return asset(revision ? `${file}?v=${revision}` : file);
}
