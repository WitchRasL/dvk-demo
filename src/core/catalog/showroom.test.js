import { describe, expect, it } from 'vitest';
import taxonomy from '../../data/categories.json';
import selection from '../../data/showroom-catalog.json';
import { searchSite, showroomSearchEntries } from './site-search.js';
import { catalogCrumbs, catalogRoot, productScope, productsForScope, sampleProducts,
  showroomCatalogAt, showroomPageAt, showroomPages, showroomProductAt, showroomRouteFor } from './showroom.js';

describe('Публикация всех разделов V3 с ограниченной выборкой', () => {
  it('находит условия заказа по части слова «оферта» и разным падежам', () => {
    for (const query of ['оферт', 'публичная оферта', 'оферты', 'об оферте', 'условия заказа', 'информация о сайте']) {
      expect(searchSite(query, showroomSearchEntries)[0]?.path).toBe('/company/informatsiya-o-sayte/');
    }
  });

  it('показывает по десять уникальных карточек во всех основных разделах', () => {
    const sections = catalogRoot.children.flatMap(d => d.children);
    expect(sections).toHaveLength(10);
    const products = sections.flatMap(node => {
      const items = productsForScope(node);
      expect(items).toHaveLength(10);
      return items;
    });
    expect(new Set(products.map(p => p.bitrixId)).size).toBe(100);
    expect(productsForScope(catalogRoot)).toHaveLength(100);
  });

  it('показывает сначала белый фон, затем стилизованный кадр у первых трёх товаров каждого раздела', () => {
    const originals = new Map(selection.products.map(p => [p.bitrixId, p.images]));
    for (const section of catalogRoot.children.flatMap(d => d.children)) {
      const items = productsForScope(section);
      for (const product of items.slice(0, 3)) {
        expect(product.images).toHaveLength(2);
        const [cover, scene] = product.images;
        expect(cover.base).toBe('images/catalog-covers/' + product.slug);
        expect(scene.base).toBe('images/catalog-scenes/' + product.slug);
        expect(cover.presentation).toBe('cover');
        expect(scene.presentation).toBe('photo');
        expect(scene.alt).not.toBe(cover.alt);
        for (const photo of product.images) {
          expect(photo.widths).toEqual([1280]);
          expect(photo.alt.replace(/["«»]/g, '')).toContain(product.name.replace(/["«»]/g, ''));
        }
        expect(new URL(cover.source).origin).toBe(new URL(product.sourceUrl).origin);
      }
      for (const product of items.slice(3)) {
        expect(product.images[0]).toMatchObject({ base: 'images/white-products/' + product.bitrixId, presentation: 'cover' });
        expect(product.images.slice(1)).toEqual(originals.get(product.bitrixId).slice(1));
      }
    }
  });

  it('открывает исходные адреса категорий и старые ссылки навигации в одном разделе', () => {
    for (const direction of taxonomy.directions) {
      for (const section of direction.sections) {
        const node = showroomCatalogAt(new URL(section.sourceUrl).pathname);
        expect(node.parent.direction).toBe(direction.id);
        for (const category of section.categories) {
          const original = new URL(category.sourceUrl).pathname;
          const link = '/catalog/' + [direction.slug, section.slug, category.slug].join('/');
          expect(showroomCatalogAt(link)).toBe(showroomCatalogAt(original));
          expect(showroomRouteFor(category.sourceUrl)).toBe('/showroom' + original);
        }
      }
    }
  });

  it('сохраняет собственный URL товара независимо от витрины, на которой он показан', () => {
    const museum = showroomCatalogAt('/catalog/vitriny-dlya-muzeya/');
    const mvp = productsForScope(museum).find(p => p.slug === 'muzeynaya-vitrina-mvp-12');
    expect(mvp.path).toBe('/catalog/muzeynoe-oborudovanie/muzeynaya-vitrina-mvp-12/');
    for (const product of sampleProducts) {
      expect(showroomProductAt(product.path.slice(0, -1))).toBe(product);
      expect(showroomRouteFor(product.sourceUrl)).toBe('/showroom' + product.path);
      expect(showroomRouteFor('https://msk.dvk-style.ru' + product.path)).toBe('/showroom' + product.path);
      expect(catalogCrumbs(productScope(product))[1].to).toBe('/showroom/catalog/');
      expect(product.images.length).toBeGreaterThan(0);
    }
    expect(showroomRouteFor('https://example.org' + mvp.path)).toBeNull();
  });

  it('находит информационные страницы, их родительские разделы и старый адрес доставки', () => {
    for (const page of showroomPages) {
      expect(showroomPageAt(page.path)).toBe(page);
      if (page.parent) expect(showroomPageAt(page.parent)).toBeDefined();
      expect(showroomRouteFor(page.path)).toBeTruthy();
    }
    expect(showroomRouteFor('/services/dostavka-transportom-tk-samovyvoz/')).toBe('/showroom/services/transportnye-uslugi/');
    expect(showroomRouteFor('/company/contacts/')).toBe('/showroom/contacts');
    expect(showroomRouteFor('/company/index.php')).toBe('/showroom/company/');
    expect(showroomRouteFor('/company/partners_and_clients/clients/')).toBe('/showroom/company/partners_and_clients/');
  });
});
