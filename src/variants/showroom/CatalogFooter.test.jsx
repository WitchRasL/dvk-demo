import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { sampleProducts, showroomRouteFor } from '../../core/catalog/showroom.js';
import { productSeo, sourcePath } from '../../core/catalog/showroom-seo.js';
import guides from '../../data/showroom-guides.json';
import productLinks from '../../data/showroom-product-links.json';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

const catalog = '/catalog/dlya-magazinov-bytovoy-tekhniki/';
const item = catalog + 'vitrina-demonstratsionnaya-tm-14/';

it.each([
  ['/catalog/shkafy-metallicheskie-arkhivnye/', 'Архивные шкафы', 'ШКАФЫ МЕТАЛЛИЧЕСКИЕ АРХИВНЫЕ'],
  ['/catalog/vitriny-dlya-muzeya/', 'Музейные витрины', 'ВИТРИНЫ ДЛЯ МУЗЕЯ'],
  ['/reviews/', 'Отзывы и письма', 'Отзывы клиентов'],
])('возвращает видимое название V3 и сохраняет тайтл Битрикса на %s', async (path, heading, title) => {
  await renderApp('/showroom' + path);
  expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeTruthy();
  expect(document.querySelectorAll('main h1')).toHaveLength(1);
  expect(document.title).toContain(title);
  expect(document.head.querySelector('link[rel=canonical]').href).toBe('https://dvk-style.ru' + path);
});

it('оставляет статью и все ссылки в каталоге до открытия «Подробнее»', async () => {
  await renderApp('/showroom' + catalog + '?q=витрина');
  const section = await screen.findByRole('region', { name: /Преимущества оборудования для бытовой техники/ });
  const details = section.querySelector('details');
  expect(details.open).toBe(false);
  expect(details.querySelectorAll('article a')).toHaveLength(4);
  fireEvent.click(within(section).getByText('Подробнее'));
  expect(details.open).toBe(true);
  expect(within(section).getByText('система скидок').closest('a').getAttribute('href')).toContain('/showroom/actions/');
  expect(document.head.querySelector('link[rel=canonical]').href).toBe('https://dvk-style.ru' + catalog);
  const contacts = screen.getByRole('region', { name: /Куда позвонить/ });
  expect(within(contacts).getAllByRole('button', { name: /^Обратный звонок,/ })).toHaveLength(4);
  expect(contacts.textContent).toContain('Нижний Новгород');
  expect(contacts.textContent).toContain('Уссурийск');
});

it('на смартфоне сохраняет набор номера и почту для каждого города в каталоге', async () => {
  const agent = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('iPhone');
  try {
    await renderApp('/showroom/catalog/skameyki/');
    const section = await screen.findByRole('region', { name: /Куда позвонить/ });
    const phones = within(section).getAllByRole('link', { name: /Позвонить по номеру/ });
    expect(phones.map(a => a.getAttribute('href'))).toEqual([
      'tel:+78124619751', 'tel:+74952681521', 'tel:+79312367023', 'tel:+79312367023',
    ]);
    expect(section.querySelectorAll('a[href^="mailto:"]')).toHaveLength(4);
    expect(within(section).queryByRole('button')).toBeNull();
  } finally {
    agent.mockRestore();
  }
});

it('ставит тайтл, метатеги и alt ТМ-14, а на прямом входе возвращает в родительский раздел', async () => {
  await renderApp('/showroom' + item);
  const benefits = await screen.findByRole('region', { name: 'Почему выбирают нас' });
  expect(within(benefits).getAllByRole('listitem')).toHaveLength(6);
  expect(document.title).toBe('Витрина демонстрационная ТМ-14 купить с доставкой и монтажом в Санкт-Петербурге и по России');
  expect(document.querySelector('meta[name=keywords]').content).toContain('ТМ-14');
  expect(document.querySelector('meta[name=description]').content).toContain('ТМ-14');
  expect(document.querySelector('.sr-museum__photo img').alt).toBe('Витрина демонстрационная ТМ-14');
  expect(screen.getByText('Вернуться обратно').closest('a').getAttribute('href')).toContain('/showroom' + catalog);
  expect(screen.getByText('Запросить ТЗ').closest('a').getAttribute('href')).toContain('podgotovka-tekhzadaniya');
  cleanup();
  expect(document.head.querySelector('link[rel=canonical]')).toBeNull();
});

it('разрешает исходные связи и не выводит необработанные шаблоны Битрикса', () => {
  const links = Object.values(productLinks).flat().map(([, href]) => href);
  function visit(node) {
    if (!Array.isArray(node)) return;
    if (node[0] === 'a') links.push(node[1]);
    node.forEach(visit);
  }
  Object.values(guides).forEach(({ nodes }) => visit(nodes));
  expect(links.filter(href => href.startsWith('/') && !showroomRouteFor(href))).toEqual([]);
  expect(JSON.stringify(guides)).not.toMatch(/\{CITY_P\}|<script/i);
  const products = sampleProducts.map(productSeo);
  expect(products.filter(m => !m.title || !m.description || !m.keywords || !m.alt)).toEqual([]);
  expect(products.some(m => /\{(?:CITY_P|MONT|NAME)\}/.test(JSON.stringify(m)))).toBe(false);
  expect(sourcePath('/showroom/contacts')).toBe('/company/contacts/');
  expect(sourcePath('/showroom/company/konfid.php')).toBe('/company/konfid.php');
});
