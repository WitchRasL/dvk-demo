// К двум стандартным размерам у подготовленных обложек добавляется миниатюра 480 px.
import { asset } from './base-url.js';

export const IMAGE_WIDTHS = [800, 1600];

/** @param {string} base @param {number[]} [widths] Фактические размеры файлов для srcset. */
export function srcSet(base, widths = IMAGE_WIDTHS) {
  return widths.map((width) => `${asset(`${base}-${width}.webp`)} ${width}w`).join(', ');
}

/** @param {string} base @param {number} [width] → src одного размера */
export function imageSrc(base, width = 800) {
  return asset(`${base}-${width}.webp`);
}
