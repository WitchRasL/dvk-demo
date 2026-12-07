import { cleanup, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { showroomRouteFor } from '../../core/catalog/showroom.js';
import copy from '../../data/showroom-page-text.json';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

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
