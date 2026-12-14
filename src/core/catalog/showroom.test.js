import { afterAll, describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import taxonomy from '../../data/categories.json';
import { products, featuredProducts } from './data.js';
import { museumProducts } from './museum.js';
import { getProduct, getProductById } from './lookup.js';
import { searchSite, showroomSearchEntries } from './site-search.js';
import { catalogCrumbs, catalogFolders, catalogRoot, productScope, productsForScope, sampleProducts,
  showroomCatalogAt, showroomPageAt, showroomPages, showroomProductAt, showroomRouteFor } from './showroom.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
afterAll(() => vi.unstubAllEnvs());

describe('Публикация каталога V3', () => {
  it('показывает прямые ссылки в нужном порядке и оставляет исходные пути к товарам', () => {
    const retail = showroomCatalogAt('/catalog/retail/');
    const landscape = showroomCatalogAt('/catalog/landscape/');
    const metal = showroomCatalogAt('/catalog/metal/');
    expect(metal.name).toBe('Металлическая мебель');
    expect(catalogFolders(retail).slice(0, 2).map(n => n.name)).toEqual(['Музейные витрины', 'Торговое оборудование']);
    expect(catalogFolders(landscape).at(-1).name).toBe('Детские городки');
    expect(catalogFolders(metal).slice(-2).map(n => n.name)).toEqual(['Мебель для производства', 'Металлические верстаки']);
    for (const [direction, code] of [[retail, 'vitriny-dlya-muzeya'], [landscape, 'detskie-gorodki'], [metal, 'verstaki']]) {
      const folder = showroomCatalogAt('/catalog/' + code + '/');
      expect(catalogFolders(direction)).toContain(folder);
      expect(folder.parent.children).toContain(folder);
      expect(productsForScope(folder).length).toBeGreaterThan(0);
    }
  });

  it('находит условия заказа по части слова «оферта» и разным падежам', () => {
    for (const query of ['оферт', 'публичная оферта', 'оферты', 'об оферте', 'условия заказа', 'информация о сайте']) {
      expect(searchSite(query, showroomSearchEntries)[0]?.path).toBe('/company/informatsiya-o-sayte/');
    }
  });

  it('сохраняет начальную подборку каждого раздела и показывает все добавленные карточки', () => {
    const sections = catalogRoot.children.flatMap(d => d.children);
    expect(sections).toHaveLength(10);
    const products = sections.flatMap(node => {
      const items = productsForScope(node);
      expect(items.length).toBeGreaterThanOrEqual(10);
      return items;
    });
    const publishedIds = sampleProducts.map(p => p.bitrixId);
    expect(new Set(publishedIds).size).toBe(publishedIds.length);
    expect(new Set(products.map(p => p.bitrixId))).toEqual(new Set(publishedIds));
    expect(productsForScope(catalogRoot)).toEqual(sampleProducts);
  });

  it('у каждого товара выборки и музейного архива одна фотография на белом фоне', () => {
    for (const section of catalogRoot.children.flatMap(d => d.children)) {
      const items = productsForScope(section);
      for (const [index, product] of items.entries()) {
        expect(product.images).toHaveLength(1);
        const [cover] = product.images;
        const base = index < 3 ? 'images/catalog-covers/' + product.slug : 'images/white-products/' + product.bitrixId;
        expect(cover).toMatchObject({ base, presentation: 'cover', w: 1280, h: 1024, widths: [1280] });
        expect(existsSync(resolve('public', cover.base + '-1280.webp'))).toBe(true);
        expect(cover.alt.replace(/["«»]/g, '')).toContain(product.name.replace(/["«»]/g, ''));
        if (index < 3) expect(new URL(cover.source).origin).toBe(new URL(product.sourceUrl).origin);
      }
    }
    for (const product of museumProducts) {
      expect(product.images).toHaveLength(1);
      expect(product.images[0].presentation).toBe('cover');
    }
  });

  it('прежние прямые ссылки и сохранённые позиции КП получают существующую белую обложку', () => {
    for (const legacy of [...products, ...featuredProducts]) {
      const { images } = getProduct(legacy.slug);
      expect(getProductById(legacy.id).images).toEqual(images);
      expect(images).toHaveLength(1);
      expect(images[0].presentation).toBe('cover');
      expect(existsSync(resolve('public', images[0].base + '-1280.webp'))).toBe(true);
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
    expect(showroomRouteFor('/services/dostavka-transportom-tk-samovyvoz/')).toBe('/showroom/services/transportnye-uslugi/dostavka-transportom-tk-samovyvoz/');
    expect(showroomRouteFor('/company/contacts/')).toBe('/showroom/contacts');
    expect(showroomRouteFor('/company/index.php')).toBe('/showroom/company/');
    expect(showroomRouteFor('/company/partners_and_clients/clients/')).toBe('/showroom/company/partners_and_clients/');
  });
});
