import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import App from '../../../App.jsx';
import { installBrowserStubs } from '../../../core/pages/test-utils.jsx';

vi.hoisted(() => { vi.stubEnv('VITE_DEMO', 'showroom'); });
installBrowserStubs();
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
afterAll(() => vi.unstubAllEnvs());

function Back() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Вернуться по истории</button>;
}

it('возвращает позицию, ленту товаров и выбранную отрасль после перехода в контакты', async () => {
  await act(async () => {
    render(<MemoryRouter initialEntries={['/showroom']}><App /><Back /></MemoryRouter>);
  });
  await screen.findByRole('heading', { name: /Каталог под подсветкой/ });
  fireEvent.click(document.querySelectorAll('.sr-industries__tab')[3]);
  document.querySelector('.sr-showcase__list').scrollLeft = 810;
  vi.stubGlobal('scrollY', 3825);
  await act(async () => { fireEvent.click(document.querySelector('[data-nav="contacts"] a')); });
  await screen.findByRole('heading', { level: 1, name: 'Контакты' });
  expect(document.querySelector('.request-cta')).toBeNull();
  expect(document.querySelector('.sr-footer__act')).toBeNull();
  expect(document.querySelectorAll('.sr-footer__help a')).toHaveLength(1);
  vi.stubGlobal('scrollY', 0);
  await act(async () => { fireEvent.click(screen.getByText('Вернуться по истории')); });
  await screen.findByRole('heading', { name: /Каталог под подсветкой/ });
  expect(document.querySelectorAll('.sr-footer__act')).toHaveLength(1);
  expect(document.querySelector('.sr-footer__help')).toBeNull();
  expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 3825, left: 0, behavior: 'instant' });
  expect(document.querySelector('.sr-showcase__list').scrollLeft).toBe(810);
  expect(document.querySelectorAll('.sr-industries__tab')[3].getAttribute('aria-selected')).toBe('true');
  await act(async () => { fireEvent.click(document.querySelector('.sr-header__logo')); });
  expect(window.scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'instant' });
});
