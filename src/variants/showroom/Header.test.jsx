import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('показывает обе полоски без внешнего файла и даёт прямой вход в каталог рядом с поиском', async () => {
  await renderApp('/showroom/catalog/');
  const header = within(await screen.findByRole('banner'));
  const logo = header.getByRole('link', { name: 'ДВК Стиль - на главную' });
  expect(logo.querySelectorAll('svg path')).toHaveLength(2);
  const catalog = header.getByRole('link', { name: 'Каталог' });
  expect(catalog.getAttribute('href')).toBe('/showroom/catalog/');
  fireEvent.click(header.getByRole('button', { name: 'Меню' }));
  expect(screen.getByRole('dialog', { name: 'Меню' })).toBeTruthy();
  fireEvent.click(catalog);
  expect(screen.queryByRole('dialog', { name: 'Меню' })).toBeNull();
  expect(screen.getByTestId('location').textContent).toBe('/showroom/catalog/');
});
