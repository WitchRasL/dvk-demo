import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../../core/pages/test-utils.jsx';
import { sampleProducts } from '../../../core/catalog/showroom.js';
import { displayName } from '../media-kind.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('в V3 девять плиток на главной показывают товар в обстановке, а быстрый просмотр и карточка — одно белое фото', async () => {
  await renderApp('/showroom');
  const heading = await screen.findByRole('heading', { name: /Каталог под подсветкой/ });
  const cards = within(heading.closest('section')).getAllByRole('article');
  expect(cards).toHaveLength(9);
  const directions = [];
  for (const card of cards) {
    const name = within(card).getByRole('heading').textContent;
    const product = sampleProducts.find(item => displayName(item.name) === name);
    directions.push(product.direction);
    const file = 'images/showcase-scenes/' + product.slug + '-1280.webp';
    expect(card.querySelector('img').src).toContain(file);
    expect(existsSync(resolve('public', file))).toBe(true);
    expect(card.querySelector('.sr-card__niche').dataset.kind).toBe('photo');
  }

  for (const direction of ['retail', 'landscape', 'metal']) expect(directions.filter(d => d === direction)).toHaveLength(3);
  const card = cards[0];
  const name = within(card).getByRole('heading').textContent;
  const product = sampleProducts.find(item => displayName(item.name) === name);
  const white = product.images[0].base + '-1280.webp';
  fireEvent.click(within(card).getByRole('button', { name: /Быстрый просмотр/ }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog.querySelectorAll('.gallery img')).toHaveLength(1);
  expect(dialog.querySelector('.gallery img').src).toContain(white);

  await act(async () => { fireEvent.click(within(dialog).getByRole('link', { name: 'Открыть страницу товара' })); });
  await screen.findByRole('heading', { level: 1, name }, { timeout: 5000 });
  expect(document.querySelectorAll('main .gallery img')).toHaveLength(1);
  expect(document.querySelector('main .gallery > div > img').src).toContain(white);
});
