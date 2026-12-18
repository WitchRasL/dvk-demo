import { expect, it } from 'vitest';
import catalog from '../../data/showroom-catalog.json';
import redirects from '../../data/showroom-redirects.json';
import { legacyTarget, showroomRouteFor, showroomProductAt, sampleProducts } from './showroom.js';
import { pageSeo, productSeo } from './showroom-seo.js';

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

it('в названиях разделов сохраняет обычный регистр, марки и названия серий', () => {
  const title = code => pageSeo('/catalog/' + code + '/').h1;
  for (const { code } of catalog.sections) {
    expect(title(code), code).toMatch(/^[А-ЯЁA-Z]/);
    expect(title(code), code).not.toMatch(/^[А-ЯЁ]{4,}|[А-ЯЁ]{5,}/);
  }
  expect(title('shkafy-metallicheskie-arkhivnye')).toBe('Шкафы металлические архивные');
  expect(title('vitriny-dlya-muzeya')).toBe('Витрины для музея');
  expect(title('seriya-aptek-orange')).toBe('Серия аптек «Orange»');
  expect(title('shkafy-kartotechnye-metall-zavod-')).toBe('Шкафы картотечные Металл-Завод');
  expect(pageSeo('/catalog/vitriny-dlya-muzeya/').title).toContain('ВИТРИНЫ ДЛЯ МУЗЕЯ');
});
