import { act, cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../../core/pages/test-utils.jsx';
import { sampleProducts } from '../../../core/catalog/showroom.js';
import { displayName } from '../media-kind.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it('в V3 плитка на главной, быстрый просмотр и карточка используют единственное белое фото товара', async () => {
  await renderApp('/showroom');
  const heading = await screen.findByRole('heading', { name: /Каталог под подсветкой/ });
  const cards = within(heading.closest('section')).getAllByRole('article');
  expect(cards).toHaveLength(9);
  const directions = [];
  for (const card of cards) {
    const name = within(card).getByRole('heading').textContent;
    const product = sampleProducts.find(item => displayName(item.name) === name);
    directions.push(product.direction);
    expect(card.querySelector('img').src).toContain(product.images[0].base + '-1280.webp');
    expect(card.querySelector('.sr-card__niche').dataset.kind).toBe('cover');
  }

  for (const direction of ['retail', 'landscape', 'metal']) expect(directions.filter(d => d === direction)).toHaveLength(3);
  const card = cards[0];
  const name = within(card).getByRole('heading').textContent;
  const white = card.querySelector('img').src;
  fireEvent.click(within(card).getByRole('button', { name: /Быстрый просмотр/ }));
  const dialog = await screen.findByRole('dialog');
  expect(dialog.querySelectorAll('.gallery img')).toHaveLength(1);
  expect(dialog.querySelector('.gallery img').src).toBe(white);

  await act(async () => { fireEvent.click(within(dialog).getByRole('link', { name: 'Открыть страницу товара' })); });
  await screen.findByRole('heading', { level: 1, name }, { timeout: 5000 });
  expect(document.querySelectorAll('main .gallery img')).toHaveLength(1);
  expect(document.querySelector('main .gallery > div > img').src).toBe(white);
});
