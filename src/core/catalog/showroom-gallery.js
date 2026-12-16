import covers from '../../data/showroom-product-covers.json';
import { productSeo } from './showroom-seo.js';

export function showroomGallery(product) {
  const cover = covers[product.bitrixId] ?? {
    base: 'images/white-products/' + (product.bitrixId ?? product.slug),
    alt: product.name,
  };
  const meta = productSeo(product);
  return [{
    ...cover, alt: meta.alt || cover.alt, title: meta.imageTitle,
    previewAlt: meta.previewAlt, previewTitle: meta.previewTitle,
    w: 1280, h: 1024, widths: [1280], presentation: 'cover',
  }];
}
