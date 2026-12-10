import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../../core/pages/test-utils.jsx';
import { sampleProducts } from '../../../core/catalog/showroom.js';
import { displayName } from '../media-kind.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('в V3 главная показывает по три товара каждого направления в обстановке, а быстрый просмотр открывается с белого фона', async () => {
  await renderApp('/showroom');
  const heading = await screen.findByRole('heading', { name: /Каталог под подсветкой/ });
  const cards = within(heading.closest('section')).getAllByRole('article');
  expect(cards).toHaveLength(9);
  const directions = [];
  for (const card of cards) {
    const name = within(card).getByRole('heading').textContent;
    const product = sampleProducts.find(item => displayName(item.name) === name);
    directions.push(product.direction);
    expect(card.querySelector('img').src).toContain(product.images[1].base + '-1280.webp');
  }

  for (const direction of ['retail', 'landscape', 'metal']) expect(directions.filter(d => d === direction)).toHaveLength(3);
  const card = cards[0];
  const name = within(card).getByRole('heading').textContent;
  const scene = card.querySelector('img').src;
  fireEvent.click(within(card).getByRole('button', { name: /Быстрый просмотр/ }));
  const dialog = await screen.findByRole('dialog');
  const current = () => dialog.querySelector('.gallery > div > img').src;
  const white = current();
  expect(white).toContain('/images/catalog-covers/');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Фото 2 из 2' }));
  expect(current()).toBe(scene);

  await act(async () => { fireEvent.click(within(dialog).getByRole('link', { name: 'Открыть страницу товара' })); });
  await screen.findByRole('heading', { level: 1, name });
  expect(document.querySelector('main .gallery > div > img').src).toBe(white);
});
