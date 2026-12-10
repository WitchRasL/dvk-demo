import covers from '../../data/showroom-product-covers.json';

export function showroomGallery(product) {
  const cover = covers[product.bitrixId];
  if (!cover) {
    const white = { base: 'images/white-products/' + product.bitrixId, alt: product.name,
      w: 1280, h: 1024, widths: [1280], presentation: 'cover' };
    return [white, ...product.images.slice(1)];
  }
  const { scene, ...white } = cover;
  return [white, scene].filter(Boolean).map((photo, index) => ({
    ...photo, w: 1280, h: 1024, widths: [1280], presentation: index ? 'photo' : 'cover',
  }));
}
