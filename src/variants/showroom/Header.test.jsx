import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

async function renderCatalogHeader() {
  await renderApp('/showroom/catalog/');
  await screen.findByRole('heading', { level: 1, name: 'Каталог' });
  // В jsdom роль banner получает и заголовок каталога внутри main.
  const navigation = screen.getByRole('navigation', { name: 'Основная навигация' });
  return within(navigation.closest('[role="banner"]'));
}

it('показывает обе полоски без внешнего файла и даёт прямой вход в каталог рядом с поиском', async () => {
  const header = await renderCatalogHeader();
  const logo = header.getByRole('link', { name: 'ДВК Стиль - на главную' });
  expect(logo.querySelectorAll('svg path')).toHaveLength(2);
  const catalog = header.getByRole('link', { name: 'Каталог' });
  expect(catalog.getAttribute('href')).toBe('/showroom/catalog/');
  fireEvent.click(header.getByRole('button', { name: 'Меню' }));
  expect(screen.getByRole('dialog', { name: 'Меню' })).toBeTruthy();
  await act(async () => { fireEvent.click(catalog, { button: 0 }); });
  expect(screen.queryByRole('dialog', { name: 'Меню' })).toBeNull();
  expect(screen.getByTestId('location').textContent).toBe('/showroom/catalog/');
});

it('из меню покупателей ведёт к выбору способа доставки', async () => {
  const header = await renderCatalogHeader();
  fireEvent.click(header.getByRole('button', { name: 'Покупателям' }));
  const link = header.getByRole('link', { name: 'Доставка и самовывоз' });
  expect(link.getAttribute('href')).toBe('/showroom/services/transportnye-uslugi/');
  await act(async () => { fireEvent.click(link, { button: 0 }); });
  const list = await screen.findByRole('list', { name: 'Транспортные услуги' });
  expect(within(list).getAllByRole('link')).toHaveLength(2);
});
