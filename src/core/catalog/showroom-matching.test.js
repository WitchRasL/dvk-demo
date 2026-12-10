import { describe, expect, it } from 'vitest';
import { museumProducts } from './museum.js';
import { sampleProducts } from './showroom.js';
import { dimensionRanges, fitsDimensions, productDimensions, similarShowroomProducts } from './showroom-matching.js';

const item = id => sampleProducts.find(p => p.bitrixId === id);
const range = query => dimensionRanges(new URLSearchParams(query));
describe('Габариты каталога V3', () => {
  it('учитывает порядок осей и отделяет размер корпуса сейфа от внутреннего', () => {
    expect(productDimensions(item(4136))).toEqual({ depth: 5010, width: 2410, height: 2325 });
    expect(productDimensions(item(444))).toEqual({ height: 1339, width: 440, depth: 380 });
    expect(productDimensions(item(2025))).toEqual({ height: 3200 });
    expect(productDimensions(item(187))).toEqual({ height: 1830, width: 575, depth: 500 });
  });
  it('сочетает границы включительно и не приписывает размеры индивидуальному заказу', () => {
    const { ranges } = range('widthMin=2000&widthMax=2000&depthMax=700&heightMin=2052');
    expect(fitsDimensions(item(400), ranges)).toBe(true);
    expect(fitsDimensions(item(1934), ranges)).toBe(false);
    expect(fitsDimensions(item(1934), [])).toBe(true);
    expect(productDimensions(item(414)).height).toBe(2000);
  });
  it('принимает десятичную запятую, указывает ошибку для текста и обратного диапазона', () => {
    expect(range('widthMin=40,5').ranges[0].min).toBe(40.5);
    expect(range('depthMin=800&depthMax=700').error).toContain('Глубина');
    expect(range('heightMin=-5').error).toContain('Высота');
  });
});
describe('Похожие товары V3', () => {
  it('отбирает альтернативные модели, исключает текущий ID, повторы и услуги', () => {
    const all = [...sampleProducts, ...museumProducts];
    const visible = new Set(all.map(p => p.path));
    for (const product of all) {
      const related = similarShowroomProducts(product);
      expect(related.length).toBeLessThanOrEqual(3);
      expect(new Set(related.map(p => p.bitrixId)).size).toBe(related.length);
      expect(related.every(p => p.bitrixId !== product.bitrixId && p.path !== product.path && visible.has(p.path) && !/Проектирование музеев/i.test(p.name))).toBe(true);
    }
    const related = similarShowroomProducts(item(5515));
    expect(related.length).toBeGreaterThan(0);
    expect(related.every(p => /витрин/i.test(p.name))).toBe(true);
  });
  it('предлагает для горки другие горки, а для слесарного верстака другие верстаки', () => {
    const slides = similarShowroomProducts(item(4452));
    expect(slides).toHaveLength(3);
    expect(slides.every(p => p.categoryId === 'slides' && /горк/i.test(p.name))).toBe(true);
    const workbenches = similarShowroomProducts(item(400));
    expect(workbenches.length).toBeGreaterThan(0);
    expect(workbenches.every(p => p.categoryId === 'workbenches' && /верстак/i.test(p.name))).toBe(true);
  });
});
