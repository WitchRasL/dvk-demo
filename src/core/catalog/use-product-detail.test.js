import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useProductDetail } from './use-product-detail.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('сразу показывает характеристики уже посещённой карточки, чтобы не сдвигать нижнее меню', async () => {
  const product = { bitrixId: 5022, detailChunk: 'catalog/benches.json' };
  const specs = [{ label: 'Длина', value: '1500 мм' }];
  const fetchChunk = vi.fn(async () => ({ ok: true, json: async () => ({ 5022: { specs } }) }));
  vi.stubGlobal('fetch', fetchChunk);
  const first = renderHook(() => useProductDetail(product));
  await waitFor(() => expect(first.result.current.product.specs).toEqual(specs));
  first.unmount();

  const returned = renderHook(() => useProductDetail(product));
  expect(returned.result.current.pending).toBe(false);
  expect(returned.result.current.product.specs).toEqual(specs);
  expect(fetchChunk).toHaveBeenCalledTimes(1);
});

it('после ошибки загрузки допускает повторную попытку', async () => {
  const product = { bitrixId: 7, detailChunk: 'catalog/retry.json' };
  const fetchChunk = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 503 })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ 7: { description: 'Описание' } }) });
  vi.stubGlobal('fetch', fetchChunk);
  const { result } = renderHook(() => useProductDetail(product));
  await waitFor(() => expect(result.current.failed).toBe(true));
  await act(async () => { result.current.retry(); });
  await waitFor(() => expect(result.current.product.description).toBe('Описание'));
  expect(fetchChunk).toHaveBeenCalledTimes(2);
});
