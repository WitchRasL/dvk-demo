import { cleanup, screen } from '@testing-library/react';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';
import { TILE_PHOTOS } from './tweaks/photos.js';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(cleanup);
afterAll(() => vi.unstubAllEnvs());

it.each([
  ['seyfy', 'metal-furniture'],
  ['kartoteki-praktik', 'metal-cabinets'],
])('для %s использует интерьер раздела из V3 при любой сортировке', async (code, section) => {
  await renderApp('/showroom/catalog/' + code + '/?sort=asc');
  const heading = await screen.findByRole('heading', { level: 1 });
  const image = heading.closest('header').querySelector('img');
  const { base } = TILE_PHOTOS[section];
  expect(image.getAttribute('src')).toContain(base + '-1600.webp');
  expect(image.getAttribute('srcset')).toContain(base + '-800.webp');
  expect(image.alt).toBeTruthy();
});
