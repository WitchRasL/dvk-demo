import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('открывает по ссылке на ЮВ-16 только эту серию, без ПЮ-16 и ВЮ-16', async () => {
  await renderApp('/showroom/catalog/yuvelirnoe-torgovoe-oborudovanie/?q=' + encodeURIComponent('ЮВ-16'));
  await screen.findByDisplayValue('ЮВ-16');
  const cards = document.querySelectorAll('.sr-museum__grid .sr-card');
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) expect(card.textContent).toContain('ЮВ-16');
});

it('добавляет по 20 товаров и возвращает первую порцию при изменении фильтров', async () => {
  await renderApp('/showroom/catalog/metal/');
  const more = await screen.findByRole('button', { name: 'Показать ещё' });
  const cards = () => document.querySelectorAll('.sr-museum__grid .sr-card');
  expect(cards()).toHaveLength(20);
  await act(async () => { fireEvent.click(more); });
  expect(cards()).toHaveLength(40);
  expect(more.nextElementSibling.textContent).toMatch(/^40 из /);
  await act(async () => { fireEvent.change(screen.getByPlaceholderText('Название или модель'), { target: { value: 'шкаф' } }); });
  expect(cards()).toHaveLength(20);
  expect(screen.getByTestId('location').textContent).not.toContain('page=');
});

it('показывает параметры из ссылки и применяет выбор цены к той же подборке', async () => {
  await renderApp('/showroom/catalog/?price=priced&sort=desc&page=2');
  const price = await screen.findByRole('combobox', { name: 'Цена' });
  const sort = screen.getByRole('combobox', { name: 'Сортировка' });
  expect(sort.textContent).toBe('Сначала дороже');
  expect(price.textContent).toBe('С указанной ценой');
  fireEvent.click(price);
  const options = within(screen.getByRole('listbox', { name: 'Цена' }));
  expect(options.getByRole('option', { selected: true }).textContent).toBe('С указанной ценой');
  await act(async () => { fireEvent.click(options.getByRole('option', { name: 'По запросу' })); });
  expect(screen.getByTestId('location').textContent).toBe('/showroom/catalog/?price=request&sort=desc');
  expect(price.getAttribute('aria-expanded')).toBe('false');
  const results = document.querySelectorAll('.sr-museum__grid .sr-card');
  expect(results.length).toBeGreaterThan(0);
  expect([...results].every(card => card.textContent.includes('по запросу'))).toBe(true);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' })); });
  expect(price.textContent).toBe('Любая');
  expect(sort.textContent).toBe('По каталогу');
});

it('позволяет отменить подсветку и подтвердить сортировку с клавиатуры в подразделе', async () => {
  const path = '/showroom/catalog/vitriny-dlya-muzeya/';
  await renderApp(path);
  const sort = await screen.findByRole('combobox', { name: 'Сортировка' });
  fireEvent.keyDown(sort, { key: 'End' });
  expect(screen.getByRole('listbox')).toBeTruthy();
  fireEvent.keyDown(sort, { key: 'Escape' });
  expect(screen.queryByRole('listbox')).toBeNull();
  expect(screen.getByTestId('location').textContent).toBe(path);
  fireEvent.keyDown(sort, { key: 'End' });
  await act(async () => { fireEvent.keyDown(sort, { key: 'Enter' }); });
  expect(screen.getByTestId('location').textContent).toBe(path + '?sort=desc');
  expect(sort.textContent).toBe('Сначала дороже');
});
