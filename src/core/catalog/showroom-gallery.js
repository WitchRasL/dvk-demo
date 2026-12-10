import covers from '../../data/showroom-product-covers.json';

export function showroomGallery(product) {
  const cover = covers[product.bitrixId] ?? {
    base: 'images/white-products/' + (product.bitrixId ?? product.slug),
    alt: product.name,
  };
  return [{ ...cover, w: 1280, h: 1024, widths: [1280], presentation: 'cover' }];
}
