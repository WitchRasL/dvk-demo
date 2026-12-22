import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HashRouter, MemoryRouter, useNavigate } from 'react-router';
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

it('при медленном переходе возвращает к ссылке, даже если исходный текст успели прокрутить после клика', async () => {
  const { href } = window.location;
  const state = window.history.state;
  try {
    window.history.replaceState(null, '', '#/showroom/company/nashe-proizvodstvo/');
    await act(async () => {
      render(<HashRouter><App /><HistoryButtons /></HashRouter>);
    });
    await screen.findByRole('heading', { level: 1, name: 'Наше производство' });
    const link = document.querySelector('article a[href*="vitriny-dlya-muzeya"]');
    vi.stubGlobal('scrollY', 2409);
    // В ожидании нового раздела старая страница прокрутилась ещё на 533 пикселя.
    link.addEventListener('click', () => vi.stubGlobal('scrollY', 2942), { once: true });
    await act(async () => { fireEvent.click(link); });
    await screen.findByRole('heading', { level: 1, name: 'Музейные витрины' });
    window.scrollTo.mockClear();
    await act(async () => { fireEvent.click(screen.getByText('Назад по истории')); });
    await screen.findByRole('heading', { level: 1, name: 'Наше производство' });
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 2409, left: 0, behavior: 'instant' });
  } finally {
    window.history.replaceState(state, '', href);
  }
});

it('из товара в «Аптеках» возвращается к подборке, затем к нижнему меню исходной карточки', async () => {
  const { href } = window.location;
  const state = window.history.state;
  const click = async control => act(async () => { fireEvent.click(control); });
  try {
    window.history.replaceState(null, '', '#/showroom/catalog/detskie-skameyki/detskaya-skameyka-s-167-volk/');
    await act(async () => { render(<HashRouter><App /><HistoryButtons /></HashRouter>); });
    const wolf = { level: 1, name: /С-167/ };
    const pharmacy = { level: 1, name: 'Аптеки' };
    await screen.findByRole('heading', wolf);
    const footerLink = document.querySelector('footer nav a[href$="/solutions/pharmacy"]');
    vi.stubGlobal('scrollY', 4266);
    footerLink.addEventListener('click', () => vi.stubGlobal('scrollY', 4572), { once: true });
    await click(footerLink);
    await screen.findByRole('heading', pharmacy);
    vi.stubGlobal('scrollY', 2749);
    await click(document.querySelector('main .sr-card__name a'));
    await screen.findByText('Вернуться обратно');
    await click(screen.getByText('Вернуться обратно'));
    await waitFor(() => expect(window.location.hash).toBe('#/showroom/solutions/pharmacy'));
    await screen.findByRole('heading', pharmacy);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 2749, left: 0, behavior: 'instant' });
    await click(screen.getByText('Назад по истории'));
    await screen.findByRole('heading', wolf);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 4266, left: 0, behavior: 'instant' });
  } finally {
    window.history.replaceState(state, '', href);
  }
});

it('кнопка браузера закрывает фото, затем сразу возвращает к списку проектов', async () => {
  const album = '/showroom/projects/dizayn-torgovogo-oborudovaniya/';
  await act(async () => {
    render(<MemoryRouter initialEntries={['/showroom/projects', album]}><App /><HistoryButtons /></MemoryRouter>);
  });
  const click = async control => act(async () => { fireEvent.click(control, { button: 0 }); });
  const back = screen.getByText('Назад по истории');
  await screen.findByRole('heading', { level: 1, name: 'Дизайн торгового оборудования' });
  for (const file of ['15.jpg', '18.jpg']) {
    const link = document.querySelector('.sr-project-gallery a[href$="/' + file + '"]');
    vi.stubGlobal('scrollY', 4573);
    await click(link);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await click(back);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(link);
    expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 4573, left: 0, behavior: 'instant' });
  }
  await click(back);
  expect(await screen.findByRole('heading', { level: 1, name: 'Проекты' })).toBeTruthy();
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
