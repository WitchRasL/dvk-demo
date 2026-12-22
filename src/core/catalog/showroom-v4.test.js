import { expect, it } from 'vitest';
import catalog from '../../data/showroom-catalog.json';
import redirects from '../../data/showroom-redirects.json';
import { legacyTarget, showroomCatalogAt, showroomRouteFor, showroomProductAt, sampleProducts } from './showroom.js';
import { searchSite, showroomSearchEntries } from './site-search.js';
import { pageSeo, productSeo } from './showroom-seo.js';
import { formatPrice } from '../ui/format.js';

it('каждый старый адрес ведёт на доступную страницу без цепочки переходов', () => {
  const entries = Object.entries(redirects);
  expect(entries.length).toBe(504);
  expect(entries.filter(([source, destination]) => legacyTarget(source) !== destination ||
    legacyTarget(destination) || !showroomRouteFor(destination) ||
    showroomRouteFor(encodeURI(source)) !== showroomRouteFor(destination))).toEqual([]);
  expect(legacyTarget('/%zz')).toBeNull();
});

it('сохраняет старые адреса услуг без дублирования результатов в поиске', () => {
  const paths = showroomSearchEntries.map(entry => entry.path);
  for (const slug of ['montazh-takelazh', 'zamer', 'dizayn-proekt', 'goszakazy-tendery', 'oplata']) {
    const source = '/services/' + slug + '/';
    const target = legacyTarget(source);
    expect(legacyTarget(source.slice(0, -1))).toBe(target);
    expect(paths).not.toContain(source);
    expect(paths.filter(path => path === target)).toHaveLength(1);
  }
  expect(paths).toContain('/services/transportnye-uslugi/');
});

it('каждый товар доступен по исходному пути с индивидуальными метаданными', () => {
  expect(sampleProducts.length).toBe(3832);
  expect(sampleProducts.filter(p => showroomProductAt(new URL(p.sourceUrl).pathname) !== p ||
    !productSeo(p).title || !productSeo(p).alt).map(p => p.bitrixId)).toEqual([]);
});

it('показывает действующие цены карточек ДВК и не выдаёт скидку без базовой цены за стоимость услуги', () => {
  const design = showroomProductAt('/catalog/vitriny-dlya-muzeya/proektirovanie-muzeev/');
  expect(design.price).toBeNull();
  expect(formatPrice(design)).toBe('по запросу');
  expect(showroomProductAt('/catalog/elektronika-bytovaya-tekhnika/torgovyy-ostrovok-tmd-565/').price).toBe(197130);
  expect(showroomProductAt('/catalog/shkafy-ofisnye-/shkaf-ofisnyy-kd-114-bez-polki-razbornyy/').price).toBe(17500);
  expect(sampleProducts.filter(p => p.oldPrice != null && !(p.price > 0 && p.oldPrice > p.price))
    .map(p => p.bitrixId)).toEqual([]);
});

it('в названиях разделов сохраняет обычный регистр, марки и названия серий', () => {
  const title = code => showroomCatalogAt('/catalog/' + code + '/').name;
  for (const { code } of catalog.sections) {
    expect(title(code), code).toMatch(/^[А-ЯЁA-Z]/);
    expect(title(code), code).not.toMatch(/^[А-ЯЁ]{4,}|[А-ЯЁ]{5,}/);
  }
  expect(title('shkafy-metallicheskie-arkhivnye')).toBe('Архивные шкафы');
  expect(title('vitriny-dlya-muzeya')).toBe('Музейные витрины');
  expect(title('seriya-aptek-orange')).toBe('Серия аптек «Orange»');
  expect(title('shkafy-kartotechnye-metall-zavod-')).toBe('Шкафы картотечные Металл-Завод');
  expect(pageSeo('/catalog/vitriny-dlya-muzeya/').title).toContain('ВИТРИНЫ ДЛЯ МУЗЕЯ');
});

it('по прежним формулировкам находит разделы под короткими названиями V3', () => {
  for (const [term, path, title] of [
    ['Шкафы металлические архивные', '/catalog/shkafy-metallicheskie-arkhivnye/', 'Архивные шкафы'],
    ['Островки для оптики', '/catalog/ochki/', 'Островки для очков'],
    ['Отзывы клиентов', '/reviews/', 'Отзывы и письма'],
  ]) {
    expect(searchSite(term, showroomSearchEntries)).toContainEqual(expect.objectContaining({ path, title }));
  }
});
