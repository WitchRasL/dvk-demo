import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { sampleProducts, showroomCatalogAt, showroomProductAt, showroomRouteFor } from '../../core/catalog/showroom.js';
import articles from '../../data/showroom-editorial.json';
import copy from '../../data/showroom-page-text.json';
import originalPages from '../../data/showroom-page-index.json';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('ведёт с главной к отзывам ДВК Стиль в Колпино, а из писем к форме отзыва на той же карточке Яндекс Карт', async () => {
  const reviewsUrl = 'https://yandex.ru/maps/org/dvk_stil/1517044069/reviews/';
  function checkBadge(link, image) {
    expect(link.target).toBe('_blank');
    expect(link.relList.contains('noopener')).toBe(true);
    expect(within(link).getByRole('img').src).toContain('/images/brand/' + image);
    expect(document.querySelectorAll('main .sr-yandex-review')).toHaveLength(1);
  }
  await renderApp('/showroom');
  const read = await screen.findByRole('link', { name: /Читать отзывы о ДВК Стиль в Яндексе/ });
  checkBadge(read, 'yandex-read-reviews.png');
  expect(read.href).toBe(reviewsUrl);
  const documents = within(read.parentElement);
  expect(documents.getByRole('link', { name: 'Сертификаты' }).getAttribute('href')).toBe('/showroom/company/licenses/');
  await act(async () => { fireEvent.click(documents.getByRole('link', { name: 'Благодарственные письма' })); });
  await screen.findByRole('heading', { level: 1, name: 'Отзывы и письма' });
  const write = screen.getByRole('link', { name: /Оставить отзыв о ДВК Стиль в Яндексе/ });
  checkBadge(write, 'yandex-write-review.png');
  expect(write.href).toBe(reviewsUrl + '?add-review=true');
  expect(within(write.parentElement).getByRole('link', { name: /Обсудить с менеджером/ }).getAttribute('href')).toBe('/showroom#demo-request');
});

it('показывает карту для самовывоза и фуру для доставки ДВК в транспортных услугах', async () => {
  const title = 'Доставка транспортом "ДВК Элит"';
  await renderApp('/showroom/services/transportnye-uslugi/');
  const list = await screen.findByRole('list', { name: 'Транспортные услуги' });
  const [pickup, delivery] = within(list).getAllByRole('link');
  const map = within(pickup).getByRole('img', { name: 'Доставка транспортом ТК, самовывоз' });
  const truck = within(delivery).getByRole('img', { name: title });
  expect(map.src).toContain('/images/editorial/dvk-delivery-map.jpg');
  expect(truck.src).toContain('/images/editorial/dvk-delivery-sunset.jpg');
  expect(pickup.getAttribute('href')).toBe('/showroom/services/transportnye-uslugi/dostavka-transportom-tk-samovyvoz/');
  expect(delivery.getAttribute('href')).toBe('/showroom/services/transportnye-uslugi/dostavka-transportom-dvk-elit/');
  await act(async () => { fireEvent.click(delivery); });
  await screen.findByRole('heading', { level: 1, name: title });
  const cover = document.querySelector('.sr-reading-head[data-wide-cover] img');
  expect(cover.src).toContain('/images/editorial/dvk-delivery-sunset.jpg');
  expect(cover.alt).toBe(title);
  expect(cover.srcset).not.toContain('dvk-delivery-road');
});

it('открывает описания услуг напрямую, а для доставки оставляет выбор двух вариантов', async () => {
  await renderApp('/showroom/services/');
  const sections = await screen.findByRole('list', { name: 'Страницы раздела' });
  expect(within(sections).getAllByRole('link').map(a => a.getAttribute('href'))).toEqual([
    'montazh-takelazh/montazh/', 'zamer/zamer-i-planirovka/', 'dizayn-proekt/dizayn-magazina/',
    'transportnye-uslugi/', 'goszakazy-tendery/podgotovka-tekhzadaniya/',
    'oplata/oplata-torgovogo-oborudovaniya-metallicheskoy-mebeli-detskogo-oborudovaniya/',
  ].map(path => '/showroom/services/' + path));
  const list = await screen.findByRole('list', { name: 'Услуги' });
  expect(list.hasAttribute('data-transport')).toBe(false);
  expect(within(list).getByRole('img', { name: /Доставка транспортом ТК/ }).src).toContain('/dispatch-dock.webp');
  expect(within(list).getByRole('img', { name: /ДВК Элит/ }).src).toContain('/dvk-delivery-sunset.jpg');
});

it('открывает фото внутри альбома и возвращает фокус на выбранный снимок', async () => {
  const path = '/showroom/projects/dizayn-torgovogo-oborudovaniya/';
  await renderApp(path);
  const gallery = await screen.findByRole('region', { name: 'Дизайн торгового оборудования' });
  for (const [file, name] of [['15.jpg', 'Назад к альбому'], ['18.jpg', 'Закрыть фотографию']]) {
    const link = gallery.querySelector('a[href$="/' + file + '"]');
    expect(link.target).toBe('');
    await act(async () => { fireEvent.click(link.querySelector('img'), { button: 0 }); });
    const dialog = screen.getByRole('dialog', { name: 'Дизайн торгового оборудования' });
    expect(within(dialog).getByRole('img').src).toBe(link.href);
    expect(screen.getByTestId('location').textContent).toBe(path);
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name })); });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(link);
  }
});

it.each([
  ['/company/licenses/', '.sr-directory__documents', 'Закрыть документ'],
  ['/services/dizayn-proekt/dizayn-magazina/', '.sr-publication-originals', 'К публикации'],
  ['/catalog/muzeynoe-oborudovanie/', '.sr-catalog-guide', 'К статье'],
])('показывает оригиналы на той же странице %s без перехода к файлу', async (path, selector, name) => {
  await renderApp('/showroom' + path);
  await screen.findByRole('heading', { level: 1 });
  const group = document.querySelector(selector);
  const summary = group.querySelector('summary');
  if (summary) fireEvent.click(summary);
  const links = [...group.querySelectorAll('a')].filter(a => a.querySelector('img'));
  expect(links.length).toBeGreaterThan(0);
  expect(links.every(link => !link.target && link.getAttribute('aria-haspopup') === 'dialog')).toBe(true);
  await act(async () => { fireEvent.click(links[0], { button: 0 }); });
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.getByRole('img').src).toBe(links[0].href);
  expect(screen.getByTestId('location').textContent).toBe('/showroom' + path);
  await act(async () => { fireEvent.click(dialog.getByRole('button', { name })); });
  expect(screen.queryByRole('dialog')).toBeNull();
  if (summary) expect(summary.closest('details').open).toBe(true);
  expect(document.activeElement).toBe(links[0]);
});

it('использует новые фотографии и в тексте доставки, и по ссылкам раскрытой галереи', async () => {
  await renderApp('/showroom/services/transportnye-uslugi/dostavka-transportom-dvk-elit/');
  const article = await screen.findByRole('article');
  const shipment = within(article).getByRole('img');
  expect(shipment.src).toContain('/rigging.webp');
  expect(shipment.srcset).toContain('/rigging-720.webp');
  const gallery = screen.getByText('Изображения из публикации').closest('details');
  fireEvent.click(gallery.querySelector('summary'));
  const links = within(gallery).getAllByRole('link');
  expect(links.map(a => a.href.split('/').pop())).toEqual(['dvk-delivery-map.jpg', 'packing-corner.webp']);
  for (const link of links) expect(link.querySelector('img').src).toBe(link.href);
});

it.each([
  ['/news/otgruzhena-bolshaya-partiya-skameek-dlya-torgovykh-tsentrov/', 673, 'ССС-5/1', 'bench-sss-5-1-mall'],
  ['/news/novye-skameyki-v-kataloge/', 650, 'NES-4', 'bench-nes-4-lounge'],
  ['/news/novinki-skameek-dlya-magazinov/', 644, 'NES-6С', 'bench-nes-6s-store'],
  ['/articles/detskie-ploshchadki/opasnoe-sosedstvo-s-parazitami/', 4697, 'ПЕ-50 н', 'sandbox-pe-50-n-courtyard'],
])('показывает модель в окружении на %s и сохраняет белый фон в карточке товара', (path, id, model, scene) => {
  const product = sampleProducts.find(p => p.bitrixId === id);
  expect(product.name).toContain(model);
  expect(product.images[0].base).toBe('images/white-products/' + id);
  const picture = copy[path].originals[0];
  const base = 'images/editorial/' + scene;
  expect(picture).toEqual([base + '.webp', 1280, 1024, expect.stringContaining(model), [base + '-720.webp', 720]]);
  if (path.startsWith('/news/')) {
    expect(articles[path].body).toContainEqual(['img', ...picture]);
  }
});

it('показывает фасад фабрики перед статьёй о производстве и четыре снимка в тексте', async () => {
  await renderApp('/showroom/company/nashe-proizvodstvo/');
  const article = await screen.findByRole('article');
  const main = within(screen.getByRole('main'));
  expect(main.getByRole('heading', { level: 1 }).textContent).toBe('Наше производство');
  expect(main.getAllByRole('img').map(img => img.getAttribute('src').split('/').pop())).toEqual([
    'dvk-factory-exterior.jpg', 'dvk-factory-workshop.jpg', 'woodworking.webp',
    'dvk-factory-showcases.jpg', '0765e640f7fc52ab.webp',
  ]);
  expect(within(article).getAllByRole('img')).toHaveLength(4);
  for (const image of main.getAllByRole('img')) {
    expect(image.closest('a, button')).toBeNull();
    expect(image.alt).toBeTruthy();
  }
  expect(within(article).getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual([
    'От атомного гиганта к современному производству', 'Немецкое оборудование и короткие сроки',
    'Наша продукция', 'Почему «ДВК Стиль»', 'Заключение',
  ]);
  expect(within(article).getAllByRole('listitem')).toHaveLength(5);
  expect(article.textContent).toContain('За прошедшие 25 лет');
  expect(article.textContent).not.toContain('За прошедшие 20 лет');
  expect(Array.from(article.querySelectorAll('a[href*="/catalog/"]'), link => link.getAttribute('href'))).toEqual([
    'vitriny-dlya-muzeya', 'torgovoe-oborudovanie', 'metallicheskie-shkafy',
    'detskie-ploshchadki', 'sadovye-skameyki', 'malye-arkhitekturnye-formy',
  ].map(code => '/showroom/catalog/' + code + '/'));
});

it('открывает нужные разделы каталога из текста «О компании» и списка «По теме»', async () => {
  await renderApp('/showroom/company/');
  const article = await screen.findByRole('article');
  expect(document.querySelector('.sr-reading-head[data-wide-cover]')).toBeNull();
  expect(document.querySelector('.sr-reading-cover img').src).toContain('/dvk-factory-exterior.jpg');
  expect(document.querySelector('.sr-yandex-review')).toBeNull();
  const related = screen.getByRole('list', { name: 'По теме' });
  const actions = document.querySelector('.sr-company-actions');
  expect(actions.querySelectorAll('a > span[aria-hidden="true"]')).toHaveLength(3);
  expect(actions.textContent).toContain('заказа всего в 1 клик!');
  for (const [name, code] of [
    ['детские площадки', 'detskie-ploshchadki'],
    ['металлической мебели', 'metal'],
    ['гардеробные шкафы', 'metallicheskie-garderobnye-shkafy'],
  ]) {
    for (const area of [article, related]) {
      const link = within(area).getByRole('link', { name });
      expect(link.getAttribute('href')).toBe(`/showroom/catalog/${code}/`);
    }
  }
  await act(async () => {
    fireEvent.click(within(article).getByRole('link', { name: 'детские площадки' }));
  });
  expect(await screen.findByRole('heading', { level: 1, name: 'Детские игровые площадки' })).toBeTruthy();
});

it('показывает в списке и самой новости календарь V3, сохраняя исходные адреса и даты', async () => {
  await renderApp('/showroom/news/');
  const list = await screen.findByRole('list', { name: 'Новости' });
  const dates = [...list.querySelectorAll('time')].map(t => t.dateTime);
  expect(dates.slice(0, 4)).toEqual(['2027-01-15', '2026-10-20', '2026-06-09', '2026-03-19']);
  expect(dates).toHaveLength(79);
  expect(dates.every((date, i) => !i || date < dates[i-1])).toBe(true);
  const path = copy['/news/'].entries[2];
  const source = originalPages.find(page => page.path === path);
  expect(source.date).toBe('2024-06-06');
  const link = list.querySelectorAll('a')[2];
  expect(link.getAttribute('href')).toBe('/showroom' + path);
  expect(link.textContent).toContain('дизайна 2027 года');
  await act(async () => { fireEvent.click(link); });
  await screen.findByRole('heading', { level: 1, name: /дизайна 2027 года/ });
  expect(document.querySelector('main time').dateTime).toBe(dates[2]);
  expect(document.title).toContain('дизайна 2027 года');
});

it('переходит из новости о прилавке и из блока «По теме» в прилавки-витрины', async () => {
  await renderApp('/showroom/news/prilavok-vitrina-ot-dvk-stil/');
  const article = await screen.findByRole('article');
  for (const area of [article, screen.getByRole('list', { name: 'По теме' })]) {
    expect(within(area).getByRole('link', { name: 'Прилавок - витрина' }).getAttribute('href'))
      .toBe('/showroom/catalog/prilavki-vitriny/');
  }
});

it('ведёт из публикаций в доступные товары и непустые разделы, сохраняя поиск по серии', () => {
  const links = new Set();
  function collect(node) {
    if (!Array.isArray(node)) return;
    if (node[0] === 'a') links.add(node[1]);
    node.forEach(collect);
  }
  for (const article of Object.values(articles)) collect(article.body);
  for (const page of Object.values(copy)) {
    collect(page.after);
    for (const [, href] of page.links ?? []) links.add(href);
  }
  for (const href of links) {
    const url = new URL(href, 'https://dvk-style.ru');
    if (!url.pathname.startsWith('/catalog/')) continue;
    const route = showroomRouteFor(href);
    expect(route, href).toBeTruthy();
    const resolved = new URL(route, url);
    const path = resolved.pathname.slice('/showroom'.length);
    expect(resolved.searchParams.get('q')).toBe(url.searchParams.get('q'));
    const section = showroomCatalogAt(path);
    expect(showroomProductAt(path) || (section && section.count !== 0), href).toBeTruthy();
  }
});

it('показывает всех сотрудников с портретами, должностями и рабочими контактами', async () => {
  await renderApp('/showroom/company/employees/');
  const team = await screen.findByRole('list', { name: 'Сотрудники компании' });
  const people = within(team).getAllByRole('listitem');
  expect(people).toHaveLength(10);
  expect(within(people[0]).getByText('Генеральный конструктор')).toBeTruthy();
  expect(within(people[9]).getByText('Ксения Живова')).toBeTruthy();
  for (const card of people) {
    const name = within(card).getByRole('heading').textContent;
    expect(within(card).getByRole('img', { name }).src).toContain('/company/employees/');
    expect(card.querySelector('a[href^="mailto:"]')).toBeTruthy();
    expect(card.textContent).toContain('+7 (812)');
  }
});

it('открывает тематический альбом вместе со всеми его оригиналами', async () => {
  await renderApp('/showroom/projects/detskie-igrovye-ploshchadki/');
  const gallery = await screen.findByRole('region', { name: 'Проекты детских площадок' });
  const originals = within(gallery).getAllByRole('link');
  expect(new Set(originals.map(a => a.href)).size).toBe(60);
  expect(originals.every(a => a.querySelector('img') && a.getAttribute('aria-haspopup') === 'dialog' && !a.target)).toBe(true);
});

it('сохраняет последние страницы списков Битрикса и прежние ссылки клиентов', () => {
  for (const [path, count] of [['/news/', 79], ['/articles/', 35], ['/services/', 7], ['/company/vacancies/', 6]]) {
    const entries = copy[path].entries;
    expect(new Set(entries).size).toBe(count);
    expect(entries.every(p => showroomRouteFor(p) && copy[p]?.card)).toBe(true);
  }
  expect(showroomRouteFor('/company/partners_and_clients/clients/ermitazh/')).toBe('/showroom/company/partners_and_clients/ermitazh/');
});
