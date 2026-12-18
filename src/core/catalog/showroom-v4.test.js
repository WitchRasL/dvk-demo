import { expect, it } from 'vitest';
import redirects from '../../data/showroom-redirects.json';
import { legacyTarget, showroomRouteFor, showroomProductAt, sampleProducts } from './showroom.js';
import { productSeo } from './showroom-seo.js';

it('каждый старый адрес ведёт на доступную страницу без цепочки переходов', () => {
  const entries = Object.entries(redirects);
  expect(entries.length).toBe(499);
  expect(entries.filter(([source, destination]) => legacyTarget(source) !== destination ||
    legacyTarget(destination) || !showroomRouteFor(destination) ||
    showroomRouteFor(encodeURI(source)) !== showroomRouteFor(destination))).toEqual([]);
  expect(legacyTarget('/%zz')).toBeNull();
});

it('каждый товар доступен по исходному пути с индивидуальными метаданными', () => {
  expect(sampleProducts.length).toBe(3832);
  expect(sampleProducts.filter(p => showroomProductAt(new URL(p.sourceUrl).pathname) !== p ||
    !productSeo(p).title || !productSeo(p).alt).map(p => p.bitrixId)).toEqual([]);
});
