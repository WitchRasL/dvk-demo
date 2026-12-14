import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { showroomCatalogAt, showroomProductAt, showroomRouteFor } from '../../core/catalog/showroom.js';
import articles from '../../data/showroom-editorial.json';
import copy from '../../data/showroom-page-text.json';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('открывает нужные разделы каталога из текста «О компании» и списка «По теме»', async () => {
  await renderApp('/showroom/company/');
  const article = await screen.findByRole('article');
  const related = screen.getByRole('list', { name: 'По теме' });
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
  expect(originals.every(a => a.querySelector('img') && a.target === '_blank')).toBe(true);
});

it('сохраняет последние страницы списков Битрикса и прежние ссылки клиентов', () => {
  for (const [path, count] of [['/news/', 79], ['/articles/', 35], ['/services/', 7], ['/company/vacancies/', 6]]) {
    const entries = copy[path].entries;
    expect(new Set(entries).size).toBe(count);
    expect(entries.every(p => showroomRouteFor(p) && copy[p]?.card)).toBe(true);
  }
  expect(showroomRouteFor('/company/partners_and_clients/clients/ermitazh/')).toBe('/showroom/company/partners_and_clients/ermitazh/');
});
