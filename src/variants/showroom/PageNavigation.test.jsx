import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import App from '../../App.jsx';
import { installBrowserStubs, renderApp } from '../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
afterAll(() => vi.unstubAllEnvs());

function HistoryButtons() {
  const navigate = useNavigate();
  return <>
    <button onClick={() => navigate(-1)}>Назад по истории</button>
    <button onClick={() => navigate(1)}>Вперёд по истории</button>
  </>;
}

it('возвращает позицию текста, запоминает её отдельно для каждой записи и не переносит на новые страницы', async () => {
  const start = '/showroom/company/nashe-proizvodstvo/';
  await act(async () => {
    render(<MemoryRouter initialEntries={[start]}><App /><HistoryButtons /></MemoryRouter>);
  });
  const clickAt = async (control, top, expected) => {
    vi.stubGlobal('scrollY', top);
    window.scrollTo.mockClear();
    await act(async () => { fireEvent.click(control, { button: 0 }); });
    await waitFor(() => expect(window.scrollTo).toHaveBeenLastCalledWith({ top: expected, left: 0, behavior: 'instant' }));
  };
  await screen.findByRole('heading', { level: 1, name: 'Наше производство' });
  await clickAt(document.querySelector('article a[href*="metallicheskie-shkafy"]'), 2137, 0);
  await clickAt(screen.getByText('Назад по истории'), 560, 2137);
  await clickAt(screen.getByText('Вперёд по истории'), 2237, 560);
  await clickAt(screen.getByText('Назад по истории'), 42, 2237);
});

it.each([
  ['cosmetics', 'Разделы каталога для отрасли', 'Наши проекты'],
  ['pharmacy', 'Типы оборудования', 'Товары: аптеки'],
])('оставляет один знак у соседних заголовков в решении %s', async (slug, plain, marked) => {
  await renderApp('/showroom/solutions/' + slug);
  const title = await screen.findByRole('heading', { name: plain });
  expect(title.querySelector('.sr-section-mark')).toBeNull();
  expect(screen.getByRole('heading', { name: marked }).querySelector('.sr-section-mark')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'ДВК Стиль - на главную' })).toBeTruthy();
});
